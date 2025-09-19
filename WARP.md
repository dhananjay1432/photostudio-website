# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

Studio Pro is a professional, responsive website for a photography studio specializing in portraits, commercial photography, and event photography. The project is built with vanilla HTML5, CSS3, and JavaScript (no frameworks or build tools required).

## Common Commands

### Development Server
```bash
# Start local development server (Python 3)
python -m http.server 8000

# Alternative using Node.js
npx http-server

# Access at: http://localhost:8000
```

### File Operations
```bash
# View project structure
dir /s

# Open main files for editing
code index.html css/style.css js/script.js
```

## Architecture & Structure

### Core Components
- **Single Page Application**: All content served from `index.html` with smooth scrolling navigation
- **CSS Grid/Flexbox Layout**: Modern responsive design using CSS Grid for sections and Flexbox for components
- **Vanilla JavaScript**: No external dependencies, all functionality in `js/script.js`
- **Mobile-First Design**: Progressive enhancement from mobile to desktop

### Key JavaScript Modules
The `js/script.js` file is organized into functional modules:

1. **Mobile Navigation** (`initMobileNavigation()`): Handles hamburger menu animation and mobile menu toggle
2. **Gallery Filtering** (`initGalleryFiltering()`): Implements category-based portfolio filtering with smooth animations
3. **Contact Form** (`initContactForm()`): Form validation and submission handling with inline feedback
4. **Smooth Scrolling** (`initSmoothScrolling()`): Implements smooth navigation between page sections
5. **Scroll Animations** (`initScrollAnimations()`): Intersection Observer-based animations for elements entering viewport
6. **Navbar Scroll Effects** (`initNavbarScrollEffect()`): Dynamic navbar styling and hide/show on scroll

### CSS Architecture
- **CSS Custom Properties**: Color scheme and spacing defined as CSS variables (primary gradient: `linear-gradient(135deg, #667eea 0%, #764ba2 100%)`)
- **Component-Based Styles**: Each section (hero, about, services, gallery, contact) has isolated styling
- **Responsive Breakpoints**: Mobile-first approach with breakpoints at 768px and 480px
- **Animation System**: CSS keyframes and transitions with `fade-in` utility classes for scroll animations

### Optional Enhancements
The codebase includes commented-out optional features:
- **Gallery Lightbox** (`initGalleryLightbox()`): Full-screen image viewing with overlay
- **Parallax Effect** (`initParallaxEffect()`): Hero section background parallax scrolling
- **Lazy Loading** (`initLazyLoading()`): Image lazy loading for performance optimization

## Content Management

### Image Assets
- **Hero Background**: `images/hero-bg.jpg` - Main hero section background image
- **Studio Image**: `images/studio-setup.jpg` - About section studio photograph  
- **Portfolio Samples**: `images/portrait-1.jpg`, `images/commercial-1.jpg`, `images/event-1.jpg`
- **Gallery Structure**: Additional portfolio images in `gallery/` folder (referenced but not created)

### Content Sections
1. **Hero Section**: Main headline, call-to-action buttons
2. **About Section**: Studio information, features list with checkmark icons
3. **Services Section**: Three service categories with emoji icons (📸 📢 🎉)
4. **Gallery Section**: Filterable portfolio with category buttons
5. **Contact Section**: Contact information and functional contact form
6. **Footer**: Company info, navigation links, social media

### Form Handling
Contact form includes client-side validation for:
- Required fields: name, email, service selection
- Email format validation with regex pattern
- Real-time feedback with styled success/error messages
- Form data logged to console (server integration point)

## Customization Points

### Brand Colors
- Primary gradient: Lines 86 in `css/style.css` 
- Text colors: Lines 15, 46 in `css/style.css`
- Accent color: `#667eea` used throughout for hovers and highlights

### Typography
- Display font: 'Playfair Display' for headings (imported from Google Fonts)
- Body font: 'Inter' for body text (imported from Google Fonts)
- Font imports in `index.html` line 9

### Layout Customization
- Container max-width: 1200px (line 51 in `style.css`)
- Section padding: 6rem vertical spacing standard
- Grid systems: Services (3-column), Gallery (responsive auto-fit), Contact (2-column)

### Service Categories
Services are defined in HTML with:
- Service icons (emoji characters)
- Service titles and descriptions  
- Bulleted feature lists
- Easy to add/remove services by duplicating `.service-card` structure

## Browser Compatibility
- Modern browsers: Chrome 60+, Firefox 60+, Safari 12+, Edge 79+
- Mobile browsers: iOS Safari, Chrome Mobile, Samsung Internet
- Uses modern CSS (Grid, Flexbox) and JavaScript (ES6) features
- Graceful degradation for older browsers through progressive enhancement

## Performance Considerations
- No external JavaScript libraries or frameworks
- CSS animations use GPU acceleration (`transform` properties)
- Images should be optimized for web (WebP recommended)
- Optional lazy loading available for gallery images
- Minimal HTTP requests (only Google Fonts external dependency)