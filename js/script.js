// Wait for DOM to load
document.addEventListener('DOMContentLoaded', function() {
    // Mobile Navigation
    initMobileNavigation();
    
    // Gallery Filtering
    initGalleryFiltering();
    
    // Contact Form
    initContactForm();
    
    // Smooth Scrolling
    initSmoothScrolling();
    
    // Scroll Animations
    initScrollAnimations();
    
    // Navbar Scroll Effect
    initNavbarScrollEffect();
});

// Mobile Navigation
function initMobileNavigation() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    
    if (hamburger && navMenu) {
        hamburger.addEventListener('click', function() {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
            
            // Animate hamburger
            const spans = hamburger.querySelectorAll('span');
            if (hamburger.classList.contains('active')) {
                spans[0].style.transform = 'rotate(-45deg) translate(-5px, 6px)';
                spans[1].style.opacity = '0';
                spans[2].style.transform = 'rotate(45deg) translate(-5px, -6px)';
            } else {
                spans[0].style.transform = 'none';
                spans[1].style.opacity = '1';
                spans[2].style.transform = 'none';
            }
        });
        
        // Close mobile menu when clicking on a link
        const navLinks = document.querySelectorAll('.nav-menu a');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
                const spans = hamburger.querySelectorAll('span');
                spans[0].style.transform = 'none';
                spans[1].style.opacity = '1';
                spans[2].style.transform = 'none';
            });
        });
    }
}

// Gallery Filtering with Backend API
function initGalleryFiltering() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    const galleryGrid = document.querySelector('.gallery-grid');
    
    // Load gallery items on page load
    loadGalleryItems('all');
    
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            const filter = this.getAttribute('data-filter');
            
            // Remove active class from all buttons
            filterButtons.forEach(btn => btn.classList.remove('active'));
            // Add active class to clicked button
            this.classList.add('active');
            
            // Load gallery items for selected filter
            loadGalleryItems(filter);
        });
    });
}

// Load gallery items from backend
async function loadGalleryItems(category = 'all') {
    const galleryGrid = document.querySelector('.gallery-grid');
    
    if (!galleryGrid) return;
    
    try {
        // Show loading state
        galleryGrid.innerHTML = '<div class="loading">Loading gallery...</div>';
        
        // Fetch gallery items from API
        const url = category === 'all' 
            ? '/api/gallery'
            : `/api/gallery?category=${encodeURIComponent(category)}`;
            
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success && result.items) {
            if (result.items.length === 0) {
                galleryGrid.innerHTML = '<div class="no-items">No items found for this category.</div>';
                return;
            }
            
            // Generate gallery HTML
            galleryGrid.innerHTML = result.items.map(item => `
                <div class="gallery-item" data-category="${item.category}">
                    <img src="${item.image_path}" alt="${item.image_alt || item.title}" 
                         onerror="this.src='images/placeholder.jpg'">
                    <div class="gallery-overlay">
                        <h4>${item.title}</h4>
                        <p>${item.description || ''}</p>
                    </div>
                </div>
            `).join('');
            
            // Re-initialize lightbox if it exists
            if (typeof initGalleryLightbox === 'function') {
                initGalleryLightbox();
            }
            
        } else {
            galleryGrid.innerHTML = '<div class="error">Failed to load gallery items.</div>';
        }
        
    } catch (error) {
        console.error('Gallery loading error:', error);
        galleryGrid.innerHTML = '<div class="error">Network error. Please try again later.</div>';
    }
}

// Contact Form
function initContactForm() {
    const contactForm = document.getElementById('contactForm');
    
    if (contactForm) {
        contactForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            // Get form data
            const formData = new FormData(this);
            const formObject = {};
            
            formData.forEach((value, key) => {
                formObject[key] = value;
            });
            
            // Validate form
            if (validateForm(formObject)) {
                try {
                    // Show loading state
                    const submitBtn = this.querySelector('button[type="submit"]');
                    const originalText = submitBtn.textContent;
                    submitBtn.textContent = 'Sending...';
                    submitBtn.disabled = true;
                    
                    // Send to backend API
                    const response = await fetch('/api/contact', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(formObject)
                    });
                    
                    const result = await response.json();
                    
                    if (result.success) {
                        showMessage(result.message, 'success');
                        this.reset();
                    } else {
                        showMessage(result.message || 'Something went wrong. Please try again.', 'error');
                    }
                    
                    // Reset button
                    submitBtn.textContent = originalText;
                    submitBtn.disabled = false;
                    
                } catch (error) {
                    console.error('Contact form error:', error);
                    showMessage('Network error. Please check your connection and try again.', 'error');
                    
                    // Reset button
                    const submitBtn = this.querySelector('button[type="submit"]');
                    submitBtn.textContent = 'Send Message';
                    submitBtn.disabled = false;
                }
            } else {
                showMessage('Please fill in all required fields.', 'error');
            }
        });
    }
}

// Form Validation
function validateForm(data) {
    return data.name && 
           data.email && 
           data.service && 
           isValidEmail(data.email);
}

// Email Validation
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Show Message
function showMessage(message, type) {
    // Remove existing messages
    const existingMessages = document.querySelectorAll('.form-message');
    existingMessages.forEach(msg => msg.remove());
    
    // Create message element
    const messageDiv = document.createElement('div');
    messageDiv.className = `form-message ${type}`;
    messageDiv.textContent = message;
    
    // Style the message
    messageDiv.style.padding = '1rem';
    messageDiv.style.marginTop = '1rem';
    messageDiv.style.borderRadius = '5px';
    messageDiv.style.textAlign = 'center';
    messageDiv.style.fontWeight = '500';
    
    if (type === 'success') {
        messageDiv.style.backgroundColor = '#d4edda';
        messageDiv.style.color = '#155724';
        messageDiv.style.border = '1px solid #c3e6cb';
    } else {
        messageDiv.style.backgroundColor = '#f8d7da';
        messageDiv.style.color = '#721c24';
        messageDiv.style.border = '1px solid #f5c6cb';
    }
    
    // Add message to form
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.appendChild(messageDiv);
        
        // Remove message after 5 seconds
        setTimeout(() => {
            messageDiv.remove();
        }, 5000);
    }
}

// Smooth Scrolling
function initSmoothScrolling() {
    const navLinks = document.querySelectorAll('a[href^="#"]');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href').substring(1);
            const targetElement = document.getElementById(targetId);
            
            if (targetElement) {
                const headerHeight = document.querySelector('.header').offsetHeight;
                const targetPosition = targetElement.offsetTop - headerHeight;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// Scroll Animations
function initScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);
    
    // Add fade-in class to elements that should animate
    const animatedElements = document.querySelectorAll('.service-card, .gallery-item, .about-text, .about-image');
    animatedElements.forEach(el => {
        el.classList.add('fade-in');
        observer.observe(el);
    });
}

// Navbar Scroll Effect
function initNavbarScrollEffect() {
    const header = document.querySelector('.header');
    let lastScrollTop = 0;
    
    window.addEventListener('scroll', function() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        
        if (scrollTop > 100) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        
        // Hide/show header on scroll
        if (scrollTop > lastScrollTop && scrollTop > 500) {
            header.style.transform = 'translateY(-100%)';
        } else {
            header.style.transform = 'translateY(0)';
        }
        
        lastScrollTop = scrollTop;
    });
}

// Gallery Lightbox (Optional Enhancement)
function initGalleryLightbox() {
    const galleryItems = document.querySelectorAll('.gallery-item');
    
    galleryItems.forEach(item => {
        item.addEventListener('click', function() {
            const img = this.querySelector('img');
            const title = this.querySelector('.gallery-overlay h4')?.textContent || '';
            const description = this.querySelector('.gallery-overlay p')?.textContent || '';
            
            createLightbox(img.src, title, description);
        });
    });
}

// Create Lightbox
function createLightbox(imageSrc, title, description) {
    // Create lightbox overlay
    const lightbox = document.createElement('div');
    lightbox.className = 'lightbox';
    lightbox.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        transition: opacity 0.3s ease;
    `;
    
    // Create lightbox content
    const lightboxContent = document.createElement('div');
    lightboxContent.style.cssText = `
        max-width: 90%;
        max-height: 90%;
        text-align: center;
    `;
    
    // Create image
    const img = document.createElement('img');
    img.src = imageSrc;
    img.style.cssText = `
        max-width: 100%;
        max-height: 80vh;
        object-fit: contain;
        border-radius: 10px;
    `;
    
    // Create title and description
    const info = document.createElement('div');
    info.style.cssText = `
        color: white;
        margin-top: 1rem;
    `;
    info.innerHTML = `
        ${title ? `<h3 style="margin-bottom: 0.5rem;">${title}</h3>` : ''}
        ${description ? `<p>${description}</p>` : ''}
    `;
    
    // Create close button
    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '×';
    closeBtn.style.cssText = `
        position: absolute;
        top: 2rem;
        right: 2rem;
        background: none;
        border: none;
        color: white;
        font-size: 3rem;
        cursor: pointer;
        z-index: 10001;
    `;
    
    // Assemble lightbox
    lightboxContent.appendChild(img);
    lightboxContent.appendChild(info);
    lightbox.appendChild(lightboxContent);
    lightbox.appendChild(closeBtn);
    
    // Add to page
    document.body.appendChild(lightbox);
    
    // Animate in
    setTimeout(() => {
        lightbox.style.opacity = '1';
    }, 10);
    
    // Close functionality
    const closeLightbox = () => {
        lightbox.style.opacity = '0';
        setTimeout(() => {
            document.body.removeChild(lightbox);
        }, 300);
    };
    
    closeBtn.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', function(e) {
        if (e.target === lightbox) {
            closeLightbox();
        }
    });
    
    // Close on escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeLightbox();
        }
    });
}

// Parallax Effect (Optional Enhancement)
function initParallaxEffect() {
    const hero = document.querySelector('.hero');
    
    if (hero) {
        window.addEventListener('scroll', function() {
            const scrolled = window.pageYOffset;
            const parallax = scrolled * 0.5;
            
            hero.style.backgroundPosition = `center ${parallax}px`;
        });
    }
}

// Lazy Loading for Images
function initLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.classList.remove('lazy');
                imageObserver.unobserve(img);
            }
        });
    });
    
    images.forEach(img => imageObserver.observe(img));
}

// Add CSS for mobile menu (to be added to style.css)
const mobileMenuCSS = `
@media (max-width: 768px) {
    .nav-menu {
        position: fixed;
        left: -100%;
        top: 70px;
        flex-direction: column;
        background-color: white;
        width: 100%;
        text-align: center;
        transition: 0.3s;
        box-shadow: 0 10px 27px rgba(0, 0, 0, 0.05);
        z-index: 999;
        padding: 2rem 0;
    }

    .nav-menu.active {
        left: 0;
    }

    .nav-menu li {
        margin: 1rem 0;
    }
    
    .header.scrolled {
        background: rgba(255, 255, 255, 0.98);
    }
}
`;

// Utility Functions
const utils = {
    // Debounce function
    debounce: function(func, wait, immediate) {
        let timeout;
        return function executedFunction() {
            const context = this;
            const args = arguments;
            const later = function() {
                timeout = null;
                if (!immediate) func.apply(context, args);
            };
            const callNow = immediate && !timeout;
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
            if (callNow) func.apply(context, args);
        };
    },
    
    // Get element position
    getElementPosition: function(element) {
        const rect = element.getBoundingClientRect();
        return {
            top: rect.top + window.pageYOffset,
            left: rect.left + window.pageXOffset
        };
    },
    
    // Check if element is in viewport
    isInViewport: function(element) {
        const rect = element.getBoundingClientRect();
        return (
            rect.top >= 0 &&
            rect.left >= 0 &&
            rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
            rect.right <= (window.innerWidth || document.documentElement.clientWidth)
        );
    }
};

// Load services from backend
async function loadServices() {
    try {
        const response = await fetch('/api/services');
        const result = await response.json();
        
        if (result.success && result.services) {
            updateServicesSection(result.services);
        }
    } catch (error) {
        console.error('Failed to load services:', error);
    }
}

// Update services section with backend data
function updateServicesSection(services) {
    const servicesGrid = document.querySelector('.services-grid');
    if (!servicesGrid) return;
    
    servicesGrid.innerHTML = services.map(service => `
        <div class="service-card" data-service-id="${service.id}">
            <div class="service-icon">${service.icon}</div>
            <h3>${service.name}</h3>
            <p>${service.description}</p>
            <ul>
                ${service.features.map(feature => `<li>${feature}</li>`).join('')}
            </ul>
        </div>
    `).join('');
}

// Populate contact form services dropdown
async function populateContactFormServices() {
    try {
        const response = await fetch('/api/services');
        const result = await response.json();
        
        if (result.success && result.services) {
            const serviceSelect = document.querySelector('select[name="service"]');
            if (serviceSelect) {
                // Clear existing options except the first one
                const firstOption = serviceSelect.querySelector('option');
                serviceSelect.innerHTML = '';
                serviceSelect.appendChild(firstOption);
                
                // Add services from backend
                result.services.forEach(service => {
                    const option = document.createElement('option');
                    option.value = service.name.toLowerCase().replace(/\s+/g, '-');
                    option.textContent = service.name;
                    serviceSelect.appendChild(option);
                });
            }
        }
    } catch (error) {
        console.error('Failed to load services for contact form:', error);
    }
}

// Add booking functionality
function initBookingSystem() {
    // Add event listeners for "Book Now" buttons
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('book-service-btn')) {
            e.preventDefault();
            const serviceId = e.target.dataset.serviceId;
            showBookingModal(serviceId);
        }
    });
}

// Show booking modal (you can implement a modal or redirect to booking page)
function showBookingModal(serviceId) {
    // Scroll to contact form and pre-select service
    const contactSection = document.getElementById('contact');
    const serviceSelect = document.querySelector('select[name="service"]');
    
    if (contactSection) {
        contactSection.scrollIntoView({ behavior: 'smooth' });
    }
    
    // You can enhance this to show a dedicated booking modal
    alert(`Booking feature coming soon for service ID: ${serviceId}`);
}

// Initialize all functions when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Load services and populate contact form
    loadServices();
    populateContactFormServices();
    initBookingSystem();
});

// Initialize optional enhancements if needed
// Uncomment these lines to enable additional features:
// initGalleryLightbox();
// initParallaxEffect();
// initLazyLoading();
