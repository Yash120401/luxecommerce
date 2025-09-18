/* ==================================================
   LuxeCommerce Premium Shopify Theme - Main JavaScript
   Version: 1.0.0
   Author: Premium Themes
   ================================================== */

(function () {
    'use strict';

    // ===== THEME CONFIGURATION =====
    const THEME_CONFIG = {
        animations: {
            enabled: true,
            duration: 400,
            easing: 'cubic-bezier(0.4, 0, 0.2, 1)'
        },
        features: {
            lazyLoading: true,
            smoothScroll: true,
            parallax: true,
            darkMode: true
        },
        breakpoints: {
            mobile: 768,
            tablet: 968,
            desktop: 1200
        }
    };

    // ===== UTILITY FUNCTIONS =====
    const Utils = {
        // Debounce function for performance
        debounce(func, wait, immediate) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    timeout = null;
                    if (!immediate) func.apply(this, args);
                };
                const callNow = immediate && !timeout;
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
                if (callNow) func.apply(this, args);
            };
        },

        // Throttle function for scroll events
        throttle(func, limit) {
            let inThrottle;
            return function () {
                const args = arguments;
                const context = this;
                if (!inThrottle) {
                    func.apply(context, args);
                    inThrottle = true;
                    setTimeout(() => inThrottle = false, limit);
                }
            };
        },

        // Check if element is in viewport
        isInViewport(element, threshold = 0) {
            const rect = element.getBoundingClientRect();
            return (
                rect.top >= -threshold &&
                rect.left >= -threshold &&
                rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) + threshold &&
                rect.right <= (window.innerWidth || document.documentElement.clientWidth) + threshold
            );
        },

        // Get current breakpoint
        getCurrentBreakpoint() {
            const width = window.innerWidth;
            if (width < THEME_CONFIG.breakpoints.mobile) return 'mobile';
            if (width < THEME_CONFIG.breakpoints.tablet) return 'tablet';
            if (width < THEME_CONFIG.breakpoints.desktop) return 'desktop';
            return 'wide';
        },

        // Format money
        formatMoney(amount, format = '${{amount}}') {
            const moneyAmount = (amount / 100).toFixed(2);
            return format.replace('{{amount}}', moneyAmount);
        },

        // Local storage helpers
        storage: {
            get(key) {
                try {
                    return JSON.parse(localStorage.getItem(key));
                } catch (e) {
                    return null;
                }
            },
            set(key, value) {
                try {
                    localStorage.setItem(key, JSON.stringify(value));
                } catch (e) {
                    console.warn('Cannot save to localStorage:', e);
                }
            },
            remove(key) {
                try {
                    localStorage.removeItem(key);
                } catch (e) {
                    console.warn('Cannot remove from localStorage:', e);
                }
            }
        },

        // Cookie helpers
        cookies: {
            get(name) {
                const value = `; ${document.cookie}`;
                const parts = value.split(`; ${name}=`);
                if (parts.length === 2) return parts.pop().split(';').shift();
            },
            set(name, value, days = 30) {
                const expires = new Date();
                expires.setTime(expires.getTime() + (days * 24 * 60 * 60 * 1000));
                document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`;
            }
        }
    };

    // ===== SCROLL ANIMATIONS =====
    class ScrollAnimations {
        constructor() {
            this.elements = document.querySelectorAll('.animate-on-scroll');
            this.observer = null;
            this.init();
        }

        init() {
            if (!THEME_CONFIG.animations.enabled) return;

            // Use Intersection Observer for better performance
            this.observer = new IntersectionObserver(
                (entries) => this.handleIntersection(entries),
                {
                    threshold: 0.1,
                    rootMargin: '0px 0px -50px 0px'
                }
            );

            this.elements.forEach(element => {
                this.observer.observe(element);
            });
        }

        handleIntersection(entries) {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate');
                    this.observer.unobserve(entry.target);
                }
            });
        }
    }

    // ===== PARALLAX EFFECTS =====
    class ParallaxEffects {
        constructor() {
            this.elements = document.querySelectorAll('.parallax');
            this.isScrolling = false;
            this.init();
        }

        init() {
            if (!THEME_CONFIG.features.parallax) return;

            window.addEventListener('scroll',
                Utils.throttle(() => this.handleScroll(), 10)
            );
        }

        handleScroll() {
            if (this.isScrolling) return;

            this.isScrolling = true;
            requestAnimationFrame(() => {
                const scrollTop = window.pageYOffset;

                this.elements.forEach(element => {
                    const speed = element.dataset.speed || 0.5;
                    const yPos = -(scrollTop * speed);
                    element.style.transform = `translate3d(0, ${yPos}px, 0)`;
                });

                this.isScrolling = false;
            });
        }
    }

    // ===== LAZY LOADING =====
    class LazyLoader {
        constructor() {
            this.images = document.querySelectorAll('img[data-src]');
            this.observer = null;
            this.init();
        }

        init() {
            if (!THEME_CONFIG.features.lazyLoading) return;

            this.observer = new IntersectionObserver(
                (entries) => this.handleIntersection(entries),
                { threshold: 0.1 }
            );

            this.images.forEach(img => {
                this.observer.observe(img);
            });
        }

        handleIntersection(entries) {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.loadImage(entry.target);
                    this.observer.unobserve(entry.target);
                }
            });
        }

        loadImage(img) {
            const src = img.dataset.src;
            if (!src) return;

            img.src = src;
            img.classList.add('loaded');
            img.removeAttribute('data-src');
        }
    }

    // ===== DARK MODE TOGGLE =====
    class DarkMode {
        constructor() {
            this.toggle = document.querySelector('[data-dark-mode-toggle]');
            this.body = document.body;
            this.storageKey = 'darkMode';
            this.init();
        }

        init() {
            if (!THEME_CONFIG.features.darkMode || !this.toggle) return;

            // Load saved preference
            const savedMode = Utils.storage.get(this.storageKey);
            if (savedMode) {
                this.setMode(savedMode);
            } else {
                // Check system preference
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                this.setMode(prefersDark ? 'dark' : 'light');
            }

            // Add event listener
            this.toggle.addEventListener('click', () => this.toggleMode());

            // Listen for system changes
            window.matchMedia('(prefers-color-scheme: dark)')
                .addEventListener('change', e => {
                    if (!Utils.storage.get(this.storageKey)) {
                        this.setMode(e.matches ? 'dark' : 'light');
                    }
                });
        }

        toggleMode() {
            const currentMode = this.body.classList.contains('dark-mode') ? 'dark' : 'light';
            const newMode = currentMode === 'dark' ? 'light' : 'dark';
            this.setMode(newMode);
            Utils.storage.set(this.storageKey, newMode);
        }

        setMode(mode) {
            this.body.classList.toggle('dark-mode', mode === 'dark');
            if (this.toggle) {
                this.toggle.setAttribute('aria-label',
                    mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
                );
            }
        }
    }

    // ===== CART FUNCTIONALITY =====
    class Cart {
        constructor() {
            this.drawer = document.querySelector('[data-cart-drawer]');
            this.trigger = document.querySelector('[data-cart-trigger]');
            this.close = document.querySelector('[data-cart-close]');
            this.overlay = document.querySelector('[data-cart-overlay]');
            this.count = document.querySelectorAll('[data-cart-count]');
            this.init();
        }

        init() {
            if (!this.drawer) return;

            // Event listeners
            this.trigger?.addEventListener('click', () => this.open());
            this.close?.addEventListener('click', () => this.close());
            this.overlay?.addEventListener('click', () => this.close());

            // Listen for cart updates
            document.addEventListener('cart:updated', (e) => this.updateCount(e.detail.count));

            // Initialize cart count
            this.fetchCartCount();
        }

        open() {
            this.drawer.classList.add('active');
            document.body.classList.add('cart-open');

            // Focus trap
            const firstInput = this.drawer.querySelector('input, button, select, textarea, a[href]');
            firstInput?.focus();
        }

        close() {
            this.drawer.classList.remove('active');
            document.body.classList.remove('cart-open');
        }

        updateCount(count) {
            this.count.forEach(element => {
                element.textContent = count;
                element.classList.toggle('has-items', count > 0);
            });
        }

        async fetchCartCount() {
            try {
                const response = await fetch('/cart.js');
                const cart = await response.json();
                this.updateCount(cart.item_count);
            } catch (error) {
                console.error('Error fetching cart:', error);
            }
        }

        async addItem(variantId, quantity = 1) {
            try {
                const response = await fetch('/cart/add.js', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        id: variantId,
                        quantity: quantity
                    })
                });

                if (response.ok) {
                    const item = await response.json();
                    this.fetchCartCount();
                    this.showNotification('Added to cart!', 'success');

                    // Dispatch custom event
                    document.dispatchEvent(new CustomEvent('cart:item-added', {
                        detail: { item }
                    }));

                    return item;
                } else {
                    throw new Error('Failed to add item');
                }
            } catch (error) {
                console.error('Error adding to cart:', error);
                this.showNotification('Error adding to cart', 'error');
            }
        }

        showNotification(message, type = 'info') {
            const notification = document.createElement('div');
            notification.className = `cart-notification cart-notification--${type}`;
            notification.textContent = message;

            document.body.appendChild(notification);

            // Animate in
            requestAnimationFrame(() => {
                notification.classList.add('show');
            });

            // Remove after delay
            setTimeout(() => {
                notification.classList.remove('show');
                setTimeout(() => notification.remove(), 300);
            }, 3000);
        }
    }

    // ===== PRODUCT FUNCTIONALITY =====
    class Product {
        constructor() {
            this.forms = document.querySelectorAll('[data-product-form]');
            this.quickViewButtons = document.querySelectorAll('[data-quick-view]');
            this.init();
        }

        init() {
            // Product form submissions
            this.forms.forEach(form => {
                form.addEventListener('submit', (e) => this.handleFormSubmit(e));
            });

            // Quick view buttons
            this.quickViewButtons.forEach(button => {
                button.addEventListener('click', (e) => this.handleQuickView(e));
            });

            // Variant selectors
            this.initVariantSelectors();
        }

        handleFormSubmit(e) {
            e.preventDefault();
            const form = e.target;
            const formData = new FormData(form);
            const variantId = formData.get('id');
            const quantity = formData.get('quantity') || 1;

            if (window.cart) {
                window.cart.addItem(variantId, quantity);
            }
        }

        async handleQuickView(e) {
            e.preventDefault();
            const productHandle = e.currentTarget.dataset.productHandle;

            try {
                const response = await fetch(`/products/${productHandle}.js`);
                const product = await response.json();
                this.showQuickView(product);
            } catch (error) {
                console.error('Error fetching product:', error);
            }
        }

        showQuickView(product) {
            // Create quick view modal
            const modal = this.createQuickViewModal(product);
            document.body.appendChild(modal);

            // Show modal
            requestAnimationFrame(() => {
                modal.classList.add('show');
            });
        }

        createQuickViewModal(product) {
            const modal = document.createElement('div');
            modal.className = 'quick-view-modal';
            modal.innerHTML = `
        <div class="quick-view-overlay" data-close-modal></div>
        <div class="quick-view-content">
          <button class="quick-view-close" data-close-modal>&times;</button>
          <div class="quick-view-body">
            <div class="quick-view-images">
              <img src="${product.featured_image}" alt="${product.title}">
            </div>
            <div class="quick-view-info">
              <h2>${product.title}</h2>
              <div class="price">${Utils.formatMoney(product.price)}</div>
              <form data-product-form>
                <input type="hidden" name="id" value="${product.variants[0].id}">
                <button type="submit" class="button button--primary">Add to Cart</button>
              </form>
            </div>
          </div>
        </div>
      `;

            // Close modal events
            modal.querySelectorAll('[data-close-modal]').forEach(closer => {
                closer.addEventListener('click', () => {
                    modal.classList.remove('show');
                    setTimeout(() => modal.remove(), 300);
                });
            });

            // Form submission
            const form = modal.querySelector('[data-product-form]');
            form.addEventListener('submit', (e) => this.handleFormSubmit(e));

            return modal;
        }

        initVariantSelectors() {
            const selectors = document.querySelectorAll('[data-variant-selector]');

            selectors.forEach(selector => {
                selector.addEventListener('change', (e) => {
                    this.handleVariantChange(e);
                });
            });
        }

        handleVariantChange(e) {
            const selector = e.target;
            const form = selector.closest('form');
            const selectedOptions = Array.from(form.querySelectorAll('[data-variant-selector]'))
                .map(select => select.value);

            // Find matching variant
            const productData = JSON.parse(form.dataset.product || '{}');
            const variant = productData.variants?.find(v =>
                v.options.every((option, index) => option === selectedOptions[index])
            );

            if (variant) {
                // Update hidden variant ID
                const variantIdInput = form.querySelector('input[name="id"]');
                if (variantIdInput) {
                    variantIdInput.value = variant.id;
                }

                // Update price
                const priceElement = form.querySelector('[data-price]');
                if (priceElement) {
                    priceElement.textContent = Utils.formatMoney(variant.price);
                }

                // Update availability
                const addButton = form.querySelector('[type="submit"]');
                if (addButton) {
                    addButton.disabled = !variant.available;
                    addButton.textContent = variant.available ? 'Add to Cart' : 'Sold Out';
                }
            }
        }
    }

    // ===== SEARCH FUNCTIONALITY =====
    class Search {
        constructor() {
            this.searchInput = document.querySelector('[data-search-input]');
            this.searchResults = document.querySelector('[data-search-results]');
            this.searchOverlay = document.querySelector('[data-search-overlay]');
            this.debounceDelay = 300;
            this.init();
        }

        init() {
            if (!this.searchInput) return;

            this.searchInput.addEventListener('input',
                Utils.debounce((e) => this.handleSearch(e), this.debounceDelay)
            );

            this.searchInput.addEventListener('focus', () => this.showResults());

            // Close on outside click
            document.addEventListener('click', (e) => {
                if (!e.target.closest('[data-search]')) {
                    this.hideResults();
                }
            });
        }

        async handleSearch(e) {
            const query = e.target.value.trim();

            if (query.length < 2) {
                this.hideResults();
                return;
            }

            try {
                const response = await fetch(`/search/suggest.json?q=${encodeURIComponent(query)}&resources[type]=product&resources[limit]=6`);
                const data = await response.json();
                this.showSearchResults(data.resources.results.products);
            } catch (error) {
                console.error('Search error:', error);
            }
        }

        showSearchResults(products) {
            if (!this.searchResults || !products.length) return;

            const resultsHTML = products.map(product => `
        <a href="${product.url}" class="search-result">
          <img src="${product.featured_image}" alt="${product.title}" loading="lazy">
          <div class="search-result-info">
            <h4>${product.title}</h4>
            <span class="price">${Utils.formatMoney(product.price)}</span>
          </div>
        </a>
      `).join('');

            this.searchResults.innerHTML = resultsHTML;
            this.showResults();
        }

        showResults() {
            this.searchResults?.classList.add('show');
            this.searchOverlay?.classList.add('show');
        }

        hideResults() {
            this.searchResults?.classList.remove('show');
            this.searchOverlay?.classList.remove('show');
        }
    }

    // ===== BACK TO TOP =====
    class BackToTop {
        constructor() {
            this.button = document.querySelector('#back-to-top');
            this.threshold = 300;
            this.init();
        }

        init() {
            if (!this.button) return;

            window.addEventListener('scroll',
                Utils.throttle(() => this.handleScroll(), 100)
            );

            this.button.addEventListener('click', () => this.scrollToTop());
        }

        handleScroll() {
            const shouldShow = window.pageYOffset > this.threshold;
            this.button.classList.toggle('show', shouldShow);
        }

        scrollToTop() {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }
    }

    // ===== COOKIE CONSENT =====
    class CookieConsent {
        constructor() {
            this.banner = document.querySelector('#cookie-banner');
            this.acceptBtn = this.banner?.querySelector('.cookie-banner__accept');
            this.declineBtn = this.banner?.querySelector('.cookie-banner__decline');
            this.storageKey = 'cookieConsent';
            this.init();
        }

        init() {
            if (!this.banner) return;

            // Check if already responded
            const consent = Utils.cookies.get(this.storageKey);
            if (!consent) {
                setTimeout(() => this.show(), 2000);
            }

            // Event listeners
            this.acceptBtn?.addEventListener('click', () => this.accept());
            this.declineBtn?.addEventListener('click', () => this.decline());
        }

        show() {
            this.banner.classList.add('show');
        }

        hide() {
            this.banner.classList.remove('show');
        }

        accept() {
            Utils.cookies.set(this.storageKey, 'accepted');
            this.hide();

            // Enable tracking scripts here if needed
            this.enableTracking();
        }

        decline() {
            Utils.cookies.set(this.storageKey, 'declined');
            this.hide();
        }

        enableTracking() {
            // Add Google Analytics or other tracking codes here
            console.log('Tracking enabled');
        }
    }

    // ===== NEWSLETTER SIGNUP =====
    class Newsletter {
        constructor() {
            this.forms = document.querySelectorAll('[data-newsletter-form]');
            this.init();
        }

        init() {
            this.forms.forEach(form => {
                form.addEventListener('submit', (e) => this.handleSubmit(e));
            });
        }

        async handleSubmit(e) {
            e.preventDefault();
            const form = e.target;
            const email = form.querySelector('input[type="email"]').value;
            const submitBtn = form.querySelector('[type="submit"]');

            // Disable form during submission
            submitBtn.disabled = true;
            submitBtn.textContent = 'Subscribing...';

            try {
                const response = await fetch('/contact', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: `form_type=customer&email=${encodeURIComponent(email)}&contact[tags]=newsletter`
                });

                if (response.ok) {
                    this.showSuccess(form);
                } else {
                    throw new Error('Subscription failed');
                }
            } catch (error) {
                this.showError(form, 'Subscription failed. Please try again.');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Subscribe';
            }
        }

        showSuccess(form) {
            const message = form.querySelector('[data-success-message]') || this.createMessage('Thanks for subscribing!', 'success');
            this.showMessage(form, message);
        }

        showError(form, text) {
            const message = this.createMessage(text, 'error');
            this.showMessage(form, message);
        }

        createMessage(text, type) {
            const message = document.createElement('div');
            message.className = `form-message form-message--${type}`;
            message.textContent = text;
            return message;
        }

        showMessage(form, message) {
            // Remove existing messages
            const existingMessages = form.querySelectorAll('.form-message');
            existingMessages.forEach(msg => msg.remove());

            form.appendChild(message);
            setTimeout(() => message.remove(), 5000);
        }
    }

    // ===== LIVE CHAT =====
    class LiveChat {
        constructor() {
            this.widget = document.querySelector('.live-chat-widget');
            this.trigger = this.widget?.querySelector('.live-chat-trigger');
            this.window = this.widget?.querySelector('.live-chat-window');
            this.closeBtn = this.widget?.querySelector('.live-chat-close');
            this.input = this.widget?.querySelector('#chat-input');
            this.sendBtn = this.widget?.querySelector('#send-message');
            this.body = this.widget?.querySelector('.live-chat-body');
            this.init();
        }

        init() {
            if (!this.widget) return;

            // Event listeners
            this.trigger?.addEventListener('click', () => this.toggle());
            this.closeBtn?.addEventListener('click', () => this.close());
            this.sendBtn?.addEventListener('click', () => this.sendMessage());
            this.input?.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.sendMessage();
            });
        }

        toggle() {
            this.window.classList.toggle('show');
            if (this.window.classList.contains('show')) {
                this.input?.focus();
            }
        }

        close() {
            this.window.classList.remove('show');
        }

        sendMessage() {
            const message = this.input.value.trim();
            if (!message) return;

            this.addMessage(message, 'user');
            this.input.value = '';

            // Simulate bot response (replace with real chat integration)
            setTimeout(() => {
                this.addMessage('Thanks for your message! We\'ll get back to you soon.', 'bot');
            }, 1000);
        }

        addMessage(text, sender) {
            const messageElement = document.createElement('div');
            messageElement.className = `chat-message ${sender}-message`;
            messageElement.innerHTML = `<p>${text}</p>`;

            this.body.appendChild(messageElement);
            this.body.scrollTop = this.body.scrollHeight;
        }
    }

    // ===== RECENTLY VIEWED PRODUCTS =====
    class RecentlyViewed {
        constructor() {
            this.storageKey = 'recentlyViewed';
            this.maxItems = 6;
            this.init();
        }

        init() {
            // Track current product
            if (window.location.pathname.includes('/products/')) {
                this.addProduct();
            }

            // Display recently viewed products
            this.displayProducts();
        }

        addProduct() {
            const productHandle = window.location.pathname.split('/products/')[1]?.split('?')[0];
            if (!productHandle) return;

            let recentProducts = Utils.storage.get(this.storageKey) || [];

            // Remove if already exists
            recentProducts = recentProducts.filter(handle => handle !== productHandle);

            // Add to beginning
            recentProducts.unshift(productHandle);

            // Limit array size
            if (recentProducts.length > this.maxItems) {
                recentProducts = recentProducts.slice(0, this.maxItems);
            }

            Utils.storage.set(this.storageKey, recentProducts);
        }

        async displayProducts() {
            const container = document.querySelector('[data-recently-viewed]');
            if (!container) return;

            const recentProducts = Utils.storage.get(this.storageKey) || [];
            if (!recentProducts.length) return;

            try {
                const productPromises = recentProducts.map(handle =>
                    fetch(`/products/${handle}.js`).then(r => r.json())
                );

                const products = await Promise.all(productPromises);
                const validProducts = products.filter(p => p && p.id);

                if (validProducts.length) {
                    this.renderProducts(container, validProducts);
                }
            } catch (error) {
                console.error('Error loading recently viewed products:', error);
            }
        }

        renderProducts(container, products) {
            const productsHTML = products.map(product => `
        <div class="recently-viewed-item">
          <a href="/products/${product.handle}">
            <img src="${product.featured_image}" alt="${product.title}" loading="lazy">
            <h4>${product.title}</h4>
            <span class="price">${Utils.formatMoney(product.price)}</span>
          </a>
        </div>
      `).join('');

            container.innerHTML = `
        <h3>Recently Viewed</h3>
        <div class="recently-viewed-grid">
          ${productsHTML}
        </div>
      `;

            container.style.display = 'block';
        }
    }

    // ===== THEME INITIALIZATION =====
    class ThemeManager {
        constructor() {
            this.components = new Map();
            this.init();
        }

        init() {
            // Wait for DOM to be fully loaded
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.initializeComponents());
            } else {
                this.initializeComponents();
            }
        }

        initializeComponents() {
            // Initialize all components
            this.components.set('scrollAnimations', new ScrollAnimations());
            this.components.set('parallaxEffects', new ParallaxEffects());
            this.components.set('lazyLoader', new LazyLoader());
            this.components.set('darkMode', new DarkMode());
            this.components.set('cart', new Cart());
            this.components.set('product', new Product());
            this.components.set('search', new Search());
            this.components.set('backToTop', new BackToTop());
            this.components.set('cookieConsent', new CookieConsent());
            this.components.set('newsletter', new Newsletter());
            this.components.set('liveChat', new LiveChat());
            this.components.set('recentlyViewed', new RecentlyViewed());

            // Make components globally available
            window.theme = this;
            window.cart = this.components.get('cart');

            // Dispatch theme ready event
            document.dispatchEvent(new CustomEvent('theme:loaded'));

            console.log('LuxeCommerce theme loaded successfully!');
        }

        getComponent(name) {
            return this.components.get(name);
        }
    }

    // ===== START THE THEME =====
    new ThemeManager();

})();