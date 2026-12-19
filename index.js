const express = require('express');
const bodyParser = require('body-parser');
const supabaseClient = require('@supabase/supabase-js');
const dotenv = require('dotenv');

const app = express();
const port = 3000;
dotenv.config();

app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const supabase = supabaseClient.createClient(supabaseUrl, supabaseKey);

//WMATA API Key
const wmataApiKey= process.env.WMATA_API_KEY;


app.get('/', (req, res) => {
  res.sendFile('public/busReliabilityHomePage.html', { root: __dirname });
});


// READ from database: retrieves route list from database for the search dropdown menu
app.get('/routes', async (req, res) => {
  console.log('Attempting to get all Routes');

  const { data, error } = await supabase
    .from('routes')
    .select('route_id, name')
    .order('route_id');

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({ message: 'An error occurred when attempting to retrieve your data' });
  } else {
    console.log(`Received ${data.length} routes`);
    res.json(data);
  }
});

// READ from database: score card with on-time percentage and average schedule deviation
app.get('/reliability', async (req, res) => {
  const route = req.query.route;
  console.log(`Attempting to get reliability for route: ${route}`);

  if (!route) {
    res.statusCode = 400;
    res.json({ message: 'A route is required' });
    return;
  }

  // Supabase returns at most 1000 rows per request, so read in pages
  let rows = [];
  let from = 0;
  const pageSize = 1000;
  let error = null;

  while (rows.length < 2000) {
    const result = await supabase
      .from('snapshots')
      .select('deviation_min, recorded_at')
      .eq('route_id', route)
      .not('deviation_min', 'is', null)
      .order('recorded_at', { ascending: false })
      .range(from, from + pageSize - 1);

    if (result.error) {
      error = result.error;
      break;
    }
    rows = rows.concat(result.data);

    if (result.data.length < pageSize) {
        break;
    }

    from += pageSize;
  }

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({ message: 'An error occurred when attempting to retrieve your data' });
    return;
  }

  // "On time" = between 2 minutes early and 5 minutes late

  const total = rows.length;
  let onTime = 0;
  rows.forEach((r) => {
    let deviation = Number(r.deviation_min);

    if (deviation >= -2 && deviation <= 5) {
        onTime++
    }
  });

  let onTimePercentage = null;

  if (total > 0) {
    onTimePercentage = (onTime/total) * 100;
    onTimePercentage = Number(onTimePercentage.toFixed(1));
  }
  //Calculate average schedule deviation 

  let avgDelay = null;
  if (total > 0) {
    let sum = 0;

    rows.forEach((r) => {
        sum += Number(r.deviation_min);
    });

    avgDelay = sum / total;
    avgDelay = Number(avgDelay.toFixed(1));
  }

  console.log(`Calculated reliability from ${total} readings`);
  res.json({
    route: route,
    summary: {
      total_readings: total,
      on_time_pct: onTimePercentage,
      avg_delay: avgDelay
    },
  });
});


// WRITE to database: rider feedback
app.post('/feedback', async (req, res) => {
  console.log('Attempting to add Feedback');
  console.log(`Request: ${JSON.stringify(req.body)}`);

  const route = req.body.route;
  const rating = req.body.rating;
  const comment = req.body.comment || '';

  if (!route || !['accurate', 'inaccurate'].includes(rating)) {
    console.log('Invalid feedback request');
    res.statusCode = 400;
    res.json({ message: 'A route and a rating of accurate or inaccurate are required' });
    return;
  }

  if (comment.length > 500) {
    res.statusCode = 400;
    res.json({ message: 'Comments must be 500 characters or fewer' });
    return;
  }

  const { data, error } = await supabase
    .from('feedback')
    .insert([{ route_id: route, rating: rating, comment: comment }])
    .select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({ message: 'An error occurred when attempting to save your data' });
  } else {
    console.log(`Saved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

//external provider: Live bus route from WMATA
app.get('/live', async (req, res) => {
  const route = req.query.route;
  console.log(`Attempting to get live buses for route: ${route}`);

  const wmata = await fetch(
    `https://api.wmata.com/Bus.svc/json/jBusPositions?RouteID=${route}`,
    { headers: { api_key: process.env.WMATA_API_KEY } }
  );

  if (!wmata.ok) {
    console.log(`WMATA error: ${wmata.status}`);
    res.statusCode = 502;
    res.json({ message: 'An error occurred when attempting to reach WMATA' });
    return;
  }

  const body = await wmata.json();
  const buses = body.BusPositions;

  let late = 0;
  buses.forEach((bus) => {
    if (bus.Deviation > 5) {
      late++;
    }
  });

  res.json({ route: route, total: buses.length, late: late });
});

// One-time: copy WMATA's route list into the routes table
app.get('/load-routes', async (req, res) => {
  console.log('Attempting to load routes from WMATA');

  const wmata = await fetch('https://api.wmata.com/Bus.svc/json/jRoutes', {
    headers: { api_key: process.env.WMATA_API_KEY },
  });

  if (!wmata.ok) {
    console.log(`WMATA error: ${wmata.status}`);
    res.statusCode = 502;
    res.json({ message: 'An error occurred when attempting to reach WMATA' });
    return;
  }

  const body = await wmata.json();

  // keep one row per base route (drop variants like 10Av1)
  const seen = new Set();
  const rows = [];
  (body.Routes || []).forEach((r) => {
    const base = r.RouteID.replace(/v\d+$/i, '');
    if (!seen.has(base)) {
      seen.add(base);
      rows.push({ route_id: base, name: r.Name });
    }
  });

  const { data, error } = await supabase.from('routes').upsert(rows).select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({ message: 'An error occurred when attempting to save your data' });
  } else {
    console.log(`Saved ${data.length} routes`);
    res.json({ saved: data.length });
  }
});

// save current bus positions into the database
app.get('/collect', async (req, res) => {
  console.log('Attempting to collect bus positions');

  const wmata = await fetch('https://api.wmata.com/Bus.svc/json/jBusPositions', {
    headers: { 
        api_key: wmataApiKey
     },
  });

  if (!wmata.ok) {
    console.log(`WMATA error: ${wmata.status}`);
    res.statusCode = 502;
    res.json({ message: 'An error occurred when attempting to reach WMATA' });
    return;
  }

  const body = await wmata.json();
  const rows = (body.BusPositions || []).map((bus) => ({
    route_id: bus.RouteID,
    direction: bus.DirectionText,
    vehicle_id: bus.VehicleID,
    deviation_min: bus.Deviation,
  }));

  const { error } = await supabase.from('snapshots').insert(rows);

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({ message: 'An error occurred when attempting to save your data' });
  } else {
    console.log(`Saved ${rows.length} snapshots`);
    res.json({ saved: rows.length });
  }
});

app.listen(port, () => {
  console.log(`App is available on port: ${port}`);
});