// Site Settings Management
class SiteSettings {
    constructor() {
        this.apiBase = 'http://localhost:5000/api';
        this.settings = null;
        this.init();
    }

    async init() {
        await this.loadSettings();
        this.applySettings();
    }

    async loadSettings() {
        try {
            const response = await fetch(`${this.apiBase}/settings/public`);
            if (response.ok) {
                const data = await response.json();
                this.settings = data.data;
                console.log('✅ Site settings loaded:', this.settings);
            } else {
                console.warn('⚠️ Could not load settings, using defaults');
                this.setDefaultSettings();
            }
        } catch (error) {
            console.warn('⚠️ Settings API not available, using defaults:', error.message);
            this.setDefaultSettings();
        }
    }

    setDefaultSettings() {
        this.settings = {
            siteName: 'LUXE',
            siteDescription: 'Premium Fashion for the Modern World',
            companyName: 'LUXE Fashion Inc.',
            companyEmail: 'info@luxe.com',
            enableNewsletter: true,
            enableContactForm: true
        };
    }

    applySettings() {
        if (!this.settings) return;

        // Update site name in navbar
        const navBrand = document.querySelector('.navbar-brand');
        if (navBrand && this.settings.siteName) {
            navBrand.textContent = this.settings.siteName;
        }

        // Update site name in footer
        const footerBrand = document.querySelector('.footer-brand h2');
        if (footerBrand && this.settings.siteName) {
            footerBrand.textContent = this.settings.siteName;
        }

        // Update page title
        if (this.settings.siteName) {
            document.title = `${this.settings.siteName} - ${this.settings.siteDescription}`;
        }

        // Update meta description
        const metaDescription = document.querySelector('meta[name="description"]');
        if (metaDescription && this.settings.siteDescription) {
            metaDescription.setAttribute('content', this.settings.siteDescription);
        }

        // Update hero title if on home page
        const heroTitle = document.querySelector('.hero-title, .landing-title h1');
        if (heroTitle && this.settings.siteName) {
            heroTitle.textContent = this.settings.siteName;
        }

        // Update hero subtitle
        const heroSubtitle = document.querySelector('.hero-subtitle, .landing-title p');
        if (heroSubtitle && this.settings.siteDescription) {
            heroSubtitle.textContent = this.settings.siteDescription;
        }

        // Update company contact info if available
        const contactEmail = document.querySelector('.contact-email');
        if (contactEmail && this.settings.companyEmail) {
            contactEmail.textContent = this.settings.companyEmail;
        }

        console.log('✅ Settings applied to page');
    }

    // Method to refresh settings (called when admin updates settings)
    async refreshSettings() {
        await this.loadSettings();
        this.applySettings();
    }

    getSetting(key) {
        return this.settings ? this.settings[key] : null;
    }
}

// Initialize site settings
const siteSettings = new SiteSettings();

// Custom Cursor
const cursor = document.getElementById('cursor');
let mouseX = 0;
let mouseY = 0;

document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    
    cursor.style.left = mouseX + 'px';
    cursor.style.top = mouseY + 'px';
    cursor.style.opacity = '1';
});

document.addEventListener('mouseleave', () => {
    cursor.style.opacity = '0';
});

// Smooth Scrolling with Locomotive Scroll
const scroll = new LocomotiveScroll({
    el: document.querySelector('#main'),
    smooth: true,
    multiplier: 1,
    class: 'is-reveal'
});

// Set background images for collection items
const collectionItems = document.querySelectorAll('.collection-item');
collectionItems.forEach(item => {
    const imageUrl = item.getAttribute('data-image');
    if (imageUrl) {
        item.style.backgroundImage = `url(${imageUrl})`;
    }
});

// Fixed Product Image on Collection Hover
const collectionsContainer = document.querySelector('.collections-grid');
const fixedProductImage = document.getElementById('fixed-product-image');

if (collectionsContainer && fixedProductImage) {
    collectionsContainer.addEventListener('mouseenter', () => {
        fixedProductImage.style.display = 'block';
    });

    collectionsContainer.addEventListener('mouseleave', () => {
        fixedProductImage.style.display = 'none';
    });

    collectionItems.forEach(item => {
        item.addEventListener('mouseenter', function() {
            const imageUrl = this.getAttribute('data-image');
            fixedProductImage.style.backgroundImage = `url(${imageUrl})`;
            
            // Add hover effect to cursor
            cursor.style.transform = 'scale(3)';
            cursor.style.border = '2px solid rgba(26,26,26,0.3)';
        });

        item.addEventListener('mouseleave', () => {
            cursor.style.transform = 'scale(1)';
            cursor.style.border = '2px solid #1a1a1a';
        });

        // Add click handler to navigate to product page
        item.addEventListener('click', () => {
            const collectionName = item.querySelector('h3').textContent;
            // For demo purposes, using collection name as ID
            const collectionId = collectionName.replace(/\s+/g, '-').toLowerCase();
            window.location.href = `product.html?collection=${collectionId}&id=${collectionId}`;
        });

        // Add pointer cursor to indicate clickable
        item.style.cursor = 'pointer';
    });
}

// Update fixed image position
document.addEventListener('mousemove', (e) => {
    if (fixedProductImage.style.display === 'block') {
        fixedProductImage.style.left = (e.clientX + 20) + 'px';
        fixedProductImage.style.top = (e.clientY - 200) + 'px';
    }
});

// Navbar Scroll Effect
const navbar = document.getElementById('navbar');
let lastScrollY = window.scrollY;

window.addEventListener('scroll', () => {
    if (window.scrollY > 100) {
        navbar.style.background = 'rgba(250, 250, 250, 0.98)';
        navbar.style.boxShadow = '0 2px 20px rgba(0,0,0,0.1)';
    } else {
        navbar.style.background = 'rgba(250, 250, 250, 0.95)';
        navbar.style.boxShadow = 'none';
    }
    
    // Hide/show navbar on scroll
    if (window.scrollY > lastScrollY && window.scrollY > 100) {
        navbar.style.transform = 'translateY(-100%)';
    } else {
        navbar.style.transform = 'translateY(0)';
    }
    lastScrollY = window.scrollY;
});

// Hero Image Animation
const heroImage = document.getElementById('hero-main-image');
if (heroImage) {
    setInterval(() => {
        const images = [
            'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800',
            'https://images.unsplash.com/photo-1445205170230-053b83016050?w=800',
            'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800',
            'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800'
        ];
        
        const randomImage = images[Math.floor(Math.random() * images.length)];
        heroImage.style.opacity = '0';
        
        setTimeout(() => {
            heroImage.src = randomImage;
            heroImage.style.opacity = '1';
        }, 300);
    }, 5000);
}

// GSAP Animations
gsap.registerPlugin(ScrollTrigger);

// Hero animations
gsap.timeline()
    .from('.floating-element', {
        scale: 0,
        opacity: 0,
        duration: 2,
        stagger: 0.3,
        ease: "power3.out"
    })
    .from('.hero-title .line', {
        y: 100,
        opacity: 0,
        duration: 1,
        stagger: 0.2,
        ease: "power3.out"
    }, "-=1.5")
    .from('.hero-subtitle', {
        y: 50,
        opacity: 0,
        duration: 1,
        ease: "power3.out"
    }, "-=0.5")
    .from('.hero-buttons .btn', {
        y: 50,
        opacity: 0,
        duration: 0.8,
        stagger: 0.2,
        ease: "power3.out"
    }, "-=0.3");

// Collections animations
gsap.from('.collection-item', {
    scrollTrigger: {
        trigger: '.collections-grid',
        start: 'top 80%',
        end: 'bottom 20%',
        toggleActions: 'play none none reverse'
    },
    y: 100,
    opacity: 0,
    duration: 1,
    stagger: 0.2,
    ease: "power3.out"
});

// About section animations
gsap.from('.about-text h2', {
    scrollTrigger: {
        trigger: '#about',
        start: 'top 70%',
        toggleActions: 'play none none reverse'
    },
    y: 50,
    opacity: 0,
    duration: 1,
    ease: "power3.out"
});

gsap.from('.about-description', {
    scrollTrigger: {
        trigger: '#about',
        start: 'top 70%',
        toggleActions: 'play none none reverse'
    },
    y: 30,
    opacity: 0,
    duration: 1,
    delay: 0.3,
    ease: "power3.out"
});

gsap.from('.stat-item', {
    scrollTrigger: {
        trigger: '.about-stats',
        start: 'top 80%',
        toggleActions: 'play none none reverse'
    },
    y: 50,
    opacity: 0,
    duration: 0.8,
    stagger: 0.2,
    ease: "power3.out"
});

gsap.from('.grid-img', {
    scrollTrigger: {
        trigger: '.image-grid',
        start: 'top 80%',
        toggleActions: 'play none none reverse'
    },
    scale: 0.8,
    opacity: 0,
    duration: 1,
    stagger: 0.2,
    ease: "power3.out"
});

// Newsletter animations
gsap.from('.newsletter-content h2', {
    scrollTrigger: {
        trigger: '#newsletter',
        start: 'top 70%',
        toggleActions: 'play none none reverse'
    },
    x: -100,
    opacity: 0,
    duration: 1,
    ease: "power3.out"
});

gsap.from('.newsletter-form', {
    scrollTrigger: {
        trigger: '#newsletter',
        start: 'top 70%',
        toggleActions: 'play none none reverse'
    },
    y: 50,
    opacity: 0,
    duration: 1,
    delay: 0.3,
    ease: "power3.out"
});

// Parallax effect for floating elements
gsap.to('.elem1', {
    scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: 1
    },
    y: -200,
    x: 100,
    rotation: 180
});

gsap.to('.elem2', {
    scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: 1
    },
    y: -150,
    x: -50,
    rotation: -90
});

gsap.to('.elem3', {
    scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: 1
    },
    y: -100,
    x: -100,
    rotation: 270
});

// Interactive buttons
const buttons = document.querySelectorAll('.btn');
buttons.forEach(button => {
    button.addEventListener('mouseenter', () => {
        gsap.to(button, {
            scale: 1.05,
            duration: 0.3,
            ease: "power2.out"
        });
        
        cursor.style.transform = 'scale(2)';
        cursor.style.border = '2px solid rgba(26,26,26,0.3)';
    });
    
    button.addEventListener('mouseleave', () => {
        gsap.to(button, {
            scale: 1,
            duration: 0.3,
            ease: "power2.out"
        });
        
        cursor.style.transform = 'scale(1)';
        cursor.style.border = '2px solid #1a1a1a';
    });
});

// Newsletter form functionality
const emailInput = document.querySelector('.email-input');
const subscribeBtn = document.querySelector('.newsletter-form .btn');

if (subscribeBtn) {
    subscribeBtn.addEventListener('click', () => {
        const email = emailInput.value.trim();
        if (email && validateEmail(email)) {
            // Add animation
            gsap.to(subscribeBtn, {
                scale: 0.95,
                duration: 0.1,
                yoyo: true,
                repeat: 1
            });
            
            // Simulate success
            subscribeBtn.textContent = 'Subscribed!';
            subscribeBtn.style.background = '#4CAF50';
            emailInput.value = '';
            
            setTimeout(() => {
                subscribeBtn.textContent = 'Subscribe';
                subscribeBtn.style.background = '#1a1a1a';
            }, 2000);
        } else {
            // Error animation
            gsap.to(emailInput, {
                x: -10,
                duration: 0.1,
                repeat: 5,
                yoyo: true,
                ease: "power2.inOut"
            });
            emailInput.style.borderColor = '#ff6b6b';
            
            setTimeout(() => {
                emailInput.style.borderColor = '#333';
            }, 2000);
        }
    });
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Cart functionality
const cartIcon = document.querySelector('.cart-icon');
const cartCount = document.querySelector('.cart-count');
let cartItems = 0;

if (cartIcon) {
    cartIcon.addEventListener('click', () => {
        gsap.to(cartIcon, {
            scale: 1.2,
            duration: 0.2,
            yoyo: true,
            repeat: 1
        });
    });
}

// Add to cart functionality for collection items
collectionItems.forEach(item => {
    item.addEventListener('click', () => {
        cartItems++;
        cartCount.textContent = cartItems;
        
        // Animation for cart update
        gsap.fromTo(cartCount, 
            { scale: 1 },
            { scale: 1.5, duration: 0.3, yoyo: true, repeat: 1 }
        );
        
        // Show notification
        showNotification('Item added to cart!');
    });
});

function showNotification(message) {
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: #1a1a1a;
        color: white;
        padding: 1rem 2rem;
        border-radius: 50px;
        z-index: 10000;
        font-weight: 600;
        opacity: 0;
        transform: translateX(100%);
    `;
    
    document.body.appendChild(notification);
    
    gsap.to(notification, {
        opacity: 1,
        x: 0,
        duration: 0.5,
        ease: "power3.out"
    });
    
    setTimeout(() => {
        gsap.to(notification, {
            opacity: 0,
            x: 100,
            duration: 0.5,
            ease: "power3.in",
            onComplete: () => {
                document.body.removeChild(notification);
            }
        });
    }, 3000);
}

// Smooth anchor scrolling
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            scroll.scrollTo(target);
        }
    });
});

// Loading animation
window.addEventListener('load', () => {
    gsap.to('.hero-title .line', {
        duration: 1,
        y: 0,
        stagger: 0.2,
        ease: "power3.out"
    });
});

// Resize handler
window.addEventListener('resize', () => {
    scroll.update();
});
