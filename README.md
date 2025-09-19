# Studio Pro - Photography Studio Website

A professional photography studio website with admin panel, built with Node.js, Express, and Supabase.

## Features

- 🎨 Modern, responsive design
- 📸 Gallery with category filtering
- 🔧 Admin panel for content management
- 📧 Contact form with email notifications
- 📅 Booking system
- 🔐 Secure admin authentication
- 🗄️ Supabase database integration

## Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Node.js, Express.js
- **Database**: Supabase (PostgreSQL)
- **Authentication**: JWT tokens
- **Styling**: Custom CSS with modern design

## Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Supabase account

### Installation

1. Clone the repository
```bash
git clone <your-repo-url>
cd photostudio
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
```bash
cp .env.example .env
```

4. Configure your `.env` file with:
   - `SUPABASE_URL`: Your Supabase project URL
   - `SUPABASE_ANON_KEY`: Your Supabase anonymous key
   - `JWT_SECRET`: A secure random string for JWT tokens

5. Run the database schema
   - Go to your Supabase dashboard
   - Run the SQL from `database/supabase-schema.sql`

6. Start the server
```bash
npm start
```

7. Visit `http://localhost:3000`

## Admin Access

- **URL**: `http://localhost:3000/admin.html`
- **Email**: `admin@photostudio.com`
- **Password**: `admin123`

## Deployment on Render

1. Push your code to GitHub
2. Connect your GitHub repo to Render
3. Create a new Web Service
4. Set environment variables in Render dashboard:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `JWT_SECRET`
5. Deploy!

## Project Structure

```
photostudio/
├── config/
│   └── supabase.js          # Supabase configuration
├── css/
│   └── style.css            # Main stylesheet
├── database/
│   ├── supabase-schema.sql  # Database schema
│   └── fix-rls-policies.sql # RLS policies
├── images/                  # Gallery images
├── js/
│   └── script.js           # Frontend JavaScript
├── routes/                  # API routes
│   ├── admin.js
│   ├── bookings.js
│   ├── contact.js
│   ├── gallery.js
│   ├── services.js
│   └── upload.js
├── scripts/
│   └── initDatabase.js     # Database initialization
├── uploads/                 # File uploads
├── admin.html              # Admin panel
├── index.html              # Main website
├── server.js               # Express server
└── package.json
```

## API Endpoints

- `GET /api/health` - Health check
- `GET /api/services` - Get all services
- `GET /api/gallery` - Get gallery items
- `POST /api/contact` - Submit contact form
- `POST /api/bookings` - Create booking
- `POST /api/admin/login` - Admin login
- `GET /api/admin/dashboard` - Admin dashboard data

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details