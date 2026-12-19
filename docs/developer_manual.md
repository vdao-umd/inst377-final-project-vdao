# Developer Manual

## Installation and Dependencies

### Before Installation
Make sure to have the following applications installed and set up:
- Node.js 
- npm
- Git
- Visual Studio Code (recommended)
- Supabase account for database access

Run these in Terminal to verify Node.js and npm are installed:
- `node -v`
- `npm -v`

### Downloading the Application
1. Clone the project repository from GitHub in the terminal:
`git clone YOUR_GITHUB_REPOSITORY_URL`

2. Navigate into the project directory:
`cd YOUR_PROJECT_FOLDER`

3. Install all the necessary project dependencies from package.json:
`npm install`

### Backend Dependencies
The application uses these dependencies listed in package.json:
- **Express:** Central hub for the web server and allow developers to define API endpoints, handle HTTPS requests, and control server behavior.
- **@supabase/server:** Provides Supabase server-related functionality
- **@supabase/supabase-js** Connects app to Supabase database
- **dotenv:** Loads environment variables from .env file
- **body-parser:** Parse incoming request bodies in a middleware before your handlers, available under the req.body property
- **nodemon:** Automatically restarting the node application when file changes in the directory are detected
- **env:** File that stores key=value settings (API keys, database URLs) kept outside the source code

### Frontend Javascript Libraries
These libraries were loaded into the frontend through CDN links in their designated HTML file and do not need to be installed through npm
- **Chart.js:** Create a bar chart to compare bus reliability performance
- **Swiper.js:** Create a carousel for pictures of Metrobuses

### Environmental Variables
This application uses environmental variables to securely store API keys and database credentials.
Create a .env file in the root directory of the project and add the required credentials:
- `SUPABASE_URL= your_supabase_url`
- `SUPABASE_PUBLISHABLE_KEY = your_supabase_key`
- `WMATA_API_KEY = your_wmata_api_key`

**DO NOT** upload your .env file or expose API Keys in the GitHubt  repository.

### Supabase Database Configuration
Future developers should make their own Supabase database.
To configure a new Supabase project:
- Create a Supabase account at https://supabase.com
- Create a new Supabase project
- Open Supabase Table Editor
- Create these 3 tables with these variables

**routes**
| Column | Data Type |
| :--- | :---: |
| route_id | Text |
| name | Text |

**snapshots**
| Column | Data Type |
| :--- | :---: |
| id | int8 |
| created_at | timestampz |
| route_id | text |
| direction | text |
| vehicle_id | int8 |
| deviation_min | numeric |
| recorded_at | timestampz |

**feedback**
| Column | Data Type |
| :--- | :---: |
| id | int8 |
| route_id | Text |
| comment | Text |
| created_at | timestampz |