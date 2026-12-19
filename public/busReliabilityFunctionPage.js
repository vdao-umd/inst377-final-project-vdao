let currentRoute = null;
let routeChart = null;

//Populate route dropdowns 
function createRouteOption(route) {
    const routeOption = document.createElement('option');

    routeOption.textContent = route.name;
    routeOption.value = route.route_id;

    return routeOption;
}

function populateForm() {
    console.log('Attempting to Populate Route Dropdowns');

    fetch('/routes')
        .then((response) => response.json())
        .then((responseJson) => {
            const routeSelect = document.getElementById('route-input');
            const compareRoutes = document.getElementById('compare-routes');

            responseJson.forEach((route) => {
                routeSelect.appendChild(createRouteOption(route));
                compareRoutes.appendChild(createRouteOption(route));
            });
        })
        .catch((error) => {
            console.log('Could not load route options', error);
            document.getElementById('message').textContent = 'Could not load the route list. Please refresh the page.';
        });
}

function getLabel(percent, readings) {
    if (readings < 100) {
        return 'Not enough data yet';
    } else if (percent >= 85) {
        return 'Usually on time';
    } else if (percent >= 70) {
        return 'Sometimes late'
    } else {
        return 'Often late';
    }
}

// loading score card
async function loadCard(route) {
    const message = document.getElementById('message');
    const card = document.getElementById('score-card');

    message.textContent = "Loading...";
    card.style.display = 'none';

    try {
        const data = await fetch(
        `/reliability?route=${encodeURIComponent(route)}`
        ).then((result) => result.json());

        if (data.message) {
            message.textContent = data.message;
            return;
        }

        const s = data.summary;

        if (s.total_readings === 0) {
            message.textContent = 'No data for this route yet.';
            return;
        }

        currentRoute = route;

        document.getElementById('card-route').textContent = `Route ${data.route}`;
        document.getElementById('card-percent').textContent = `${s.on_time_pct}% on time`;
        document.getElementById('card-label').textContent = getLabel(s.on_time_pct, s.total_readings);
        document.getElementById('card-delay').textContent = `Average schedule deviation: ${s.avg_delay} min`;
        document.getElementById('card-readings').textContent = `Based on ${s.total_readings} readings`;

        message.textContent = '';
        card.style.display = 'block';

        loadLive(route);

    }
    catch (error) {

        message.textContent = 'Could not load data. Please try again.';

    }
}
// Live bus information
async function loadLive(route) {

    const liveText = document.getElementById('card-live');

    try {

        const data = await fetch(
            `/live?route=${encodeURIComponent(route)}`
        ).then((result) => result.json());

        if (data.message) {
            liveText.textContent = 'Live status is unavailable right now.';
            return;
        }

        if (data.total === 0) {
            liveText.textContent = 'No buses on this route right now.';
        }
        else if (data.late === 0) {
            liveText.textContent =
                `Right now: 0 of ${data.total} buses are running late. All buses are currently on time.`;
        }
        else {
            liveText.textContent =
                `Right now: ${data.late} of ${data.total} buses are running late.`;
        }

    }
    catch (error) {

        liveText.textContent = 'Live status is unavailable right now.';

    }

}

//Checks what routes users selected when calls the function compareRoutes(route
function compareSelectedRoutes() {
    const select = document.getElementById('compare-routes');

    const selectedRoutes = [];

    for (const option of select.options) {
        if (option.selected) {
            selectedRoutes.push(option.value)
        }
    }

    if (selectedRoutes.length === 0) {
        document.getElementById('chart-message').textContent = 'Please select at least 1 route'
        return;
    }
    compareRoutes(selectedRoutes)
}

async function compareRoutes(routes) {
    const results = [];
    const message = document.getElementById('chart-message');
    const chartContainer = document.getElementById('route-chart-container');

    message.textContent = 'Loading...'
    chartContainer.style.display = 'none';

    try {

        for (const route of routes) {
            const data = await fetch(
                `/reliability?route=${encodeURIComponent(route)}`
            ).then((result) => result.json());

            if (data.message) {
                continue;
            }

            const s = data.summary;

            if (s.total_readings > 0) {
                results.push(data);
            }
        }
        if (results.length === 0) {
                message.textContent = 'No data for those routes yet.';
                return;
            }

        drawRouteChart(results);

        message.textContent = '';
        chartContainer.style.display = 'block';
    } catch (error) {
        message.textContent = 'Could not load data. Please try again.';
    }
}

//draws the bar chart
function drawRouteChart(results) {
    if (routeChart) {
        routeChart.destroy();
    }

    const labels = results.map((r) => `Route ${r.route}`);

    const data = {
        labels: labels,

        datasets: [{
            label: 'On-time %',
            data: results.map((r) => r.summary.on_time_pct),
            backgroundColor: [
                'rgba(68, 114, 196, 0.2)',
                'rgba(112, 173, 71, 0.2)',
                'rgba(237, 125, 49, 0.2)',
                'rgba(165, 165, 165, 0.2)',
                'rgba(255, 192, 0, 0.2)'
            ],

            borderColor: [
                'rgb(68, 114, 196)',
                'rgb(112, 173, 71)',
                'rgb(237, 125, 49)',
                'rgb(165, 165, 165)',
                'rgb(255, 192, 0)'
            ],

            borderWidth: 1
        }]
    };

    const config = {
        type: 'bar',
        data: data,

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,
                    max: 100
                }
            }
        }
    };

    routeChart = new Chart(document.getElementById('route-chart'), config);
}




//Inserts a  row into Supabase for every user who submits feedback
async function sendFeedback(route, rating) {
    const feedbackMessage = document.getElementById('feedback-message');

    const comment = document.getElementById('comment-input').value;

    try {
        const response = await fetch('/feedback', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                route: route,
                rating: rating,
                comment: comment
            })
        });
        if (response.ok) {
            feedbackMessage.textContent = 'Thanks for the feedback!'
            document.getElementById('comment-input').value = '';
        } else {
            feedbackMessage.textContent = 'Could not save feedback.'
        }
    } catch (error) {
        feedbackMessage.textContent = 'Could not save feedback.'
    }


}


document.getElementById('yes-button').addEventListener('click', () => {
    sendFeedback(currentRoute,'accurate');
})
document.getElementById('no-button').addEventListener('click', () => {
    sendFeedback(currentRoute,'inaccurate');
})

document.getElementById('route-search-form').addEventListener('submit', (event) => {

    event.preventDefault();   // stops the page from reloading

    const route = document.getElementById('route-input').value;

    if (route) {
        loadCard(route);
    }
    else {
        document.getElementById('message').textContent = 'Please select a route.';
    }

});




populateForm();