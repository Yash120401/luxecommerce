/* ==================================================
   LuxeCommerce Premium Features JavaScript
   Version: 1.0.0
   Advanced Features: 3D Viewer, AI Recommendations, Smart Inventory
   ================================================== */

(function () {
    'use strict';

    // ===== 3D PRODUCT VIEWER =====
    class Product3DViewer {
        constructor() {
            this.viewers = document.querySelectorAll('[data-3d-viewer]');
            this.isWebGLSupported = this.checkWebGLSupport();
            this.init();
        }

        init() {
            if (!this.isWebGLSupported) {
                console.warn('WebGL not supported, 3D viewer disabled');
                return;
            }

            this.viewers.forEach(viewer => {
                this.initViewer(viewer);
            });
        }

        checkWebGLSupport() {
            try {
                const canvas = document.createElement('canvas');
                return !!(window.WebGLRenderingContext &&
                    (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
            } catch (e) {
                return false;
            }
        }

        async initViewer(container) {
            const productId = container.dataset.productId;
            const modelUrl = container.dataset.modelUrl;

            if (!modelUrl) {
                this.showFallback(container);
                return;
            }

            try {
                await this.loadThreeJS();
                this.createViewer(container, modelUrl);
            } catch (error) {
                console.error('Error initializing 3D viewer:', error);
                this.showFallback(container);
            }
        }

        async loadThreeJS() {
            if (window.THREE) return;

            return new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
        }

        createViewer(container, modelUrl) {
            const width = container.offsetWidth;
            const height = container.offsetHeight || 400;

            // Scene setup
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
            const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

            renderer.setSize(width, height);
            renderer.setClearColor(0x000000, 0);
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;

            container.appendChild(renderer.domElement);

            // Lighting
            const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
            scene.add(ambientLight);

            const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
            directionalLight.position.set(1, 1, 1);
            directionalLight.castShadow = true;
            scene.add(directionalLight);

            // Load model (simplified - in real implementation, use GLTFLoader)
            this.createDemoModel(scene);

            // Camera position
            camera.position.z = 5;

            // Controls
            this.addControls(container, camera, renderer, scene);

            // Render loop
            const animate = () => {
                requestAnimationFrame(animate);
                renderer.render(scene, camera);
            };
            animate();

            // Handle resize
            const handleResize = () => {
                const newWidth = container.offsetWidth;
                const newHeight = container.offsetHeight || 400;

                camera.aspect = newWidth / newHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(newWidth, newHeight);
            };

            window.addEventListener('resize', handleResize);
        }

        createDemoModel(scene) {
            // Create a demo 3D object (cube with rounded edges)
            const geometry = new THREE.BoxGeometry(2, 2, 2);
            const material = new THREE.MeshPhongMaterial({
                color: 0x00ff00,
                shininess: 100,
                specular: 0x111111
            });

            const cube = new THREE.Mesh(geometry, material);
            cube.castShadow = true;
            cube.receiveShadow = true;
            scene.add(cube);

            // Add rotation animation
            const animate = () => {
                cube.rotation.x += 0.01;
                cube.rotation.y += 0.01;
            };

            return { object: cube, animate };
        }

        addControls(container, camera, renderer, scene) {
            let isMouseDown = false;
            let previousMousePosition = { x: 0, y: 0 };
            let rotation = { x: 0, y: 0 };

            const canvas = renderer.domElement;

            canvas.addEventListener('mousedown', (e) => {
                isMouseDown = true;
                previousMousePosition = { x: e.clientX, y: e.clientY };
            });

            canvas.addEventListener('mousemove', (e) => {
                if (!isMouseDown) return;

                const deltaMove = {
                    x: e.clientX - previousMousePosition.x,
                    y: e.clientY - previousMousePosition.y
                };

                rotation.x += deltaMove.y * 0.01;
                rotation.y += deltaMove.x * 0.01;

                // Apply rotation to camera
                camera.position.x = Math.sin(rotation.y) * 5;
                camera.position.z = Math.cos(rotation.y) * 5;
                camera.position.y = Math.sin(rotation.x) * 2;
                camera.lookAt(scene.position);

                previousMousePosition = { x: e.clientX, y: e.clientY };
            });

            canvas.addEventListener('mouseup', () => {
                isMouseDown = false;
            });

            // Touch controls for mobile
            let touchStartX = 0;
            let touchStartY = 0;

            canvas.addEventListener('touchstart', (e) => {
                const touch = e.touches[0];
                touchStartX = touch.clientX;
                touchStartY = touch.clientY;
                e.preventDefault();
            });

            canvas.addEventListener('touchmove', (e) => {
                if (e.touches.length === 1) {
                    const touch = e.touches[0];
                    const deltaX = touch.clientX - touchStartX;
                    const deltaY = touch.clientY - touchStartY;

                    rotation.x += deltaY * 0.01;
                    rotation.y += deltaX * 0.01;

                    camera.position.x = Math.sin(rotation.y) * 5;
                    camera.position.z = Math.cos(rotation.y) * 5;
                    camera.position.y = Math.sin(rotation.x) * 2;
                    camera.lookAt(scene.position);

                    touchStartX = touch.clientX;
                    touchStartY = touch.clientY;
                }
                e.preventDefault();
            });
        }

        showFallback(container) {
            container.innerHTML = `
        <div class="viewer-fallback">
          <div class="fallback-icon">📦</div>
          <p>3D view not available</p>
        </div>
      `;
        }
    }

    // ===== AI-POWERED PRODUCT RECOMMENDATIONS =====
    class AIRecommendations {
        constructor() {
            this.containers = document.querySelectorAll('[data-ai-recommendations]');
            this.userBehavior = this.initUserTracking();
            this.recommendations = new Map();
            this.init();
        }

        init() {
            this.containers.forEach(container => {
                this.loadRecommendations(container);
            });

            // Track user interactions
            this.trackProductViews();
            this.trackCartAdditions();
            this.trackSearches();
        }

        initUserTracking() {
            const storageKey = 'userBehavior';
            const existing = this.getStoredData(storageKey) || {
                viewedProducts: [],
                addedToCart: [],
                searches: [],
                categories: {},
                lastActive: Date.now()
            };

            // Clean old data (keep only last 30 days)
            const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
            existing.viewedProducts = existing.viewedProducts.filter(item => item.timestamp > thirtyDaysAgo);
            existing.addedToCart = existing.addedToCart.filter(item => item.timestamp > thirtyDaysAgo);
            existing.searches = existing.searches.filter(item => item.timestamp > thirtyDaysAgo);

            return existing;
        }

        trackProductViews() {
            if (window.location.pathname.includes('/products/')) {
                const productHandle = window.location.pathname.split('/products/')[1]?.split('?')[0];
                if (productHandle) {
                    this.recordBehavior('viewedProducts', {
                        handle: productHandle,
                        timestamp: Date.now(),
                        url: window.location.href
                    });
                }
            }
        }

        trackCartAdditions() {
            document.addEventListener('cart:item-added', (e) => {
                if (e.detail && e.detail.item) {
                    this.recordBehavior('addedToCart', {
                        variantId: e.detail.item.variant_id,
                        productHandle: e.detail.item.handle,
                        timestamp: Date.now()
                    });
                }
            });
        }

        trackSearches() {
            const searchInputs = document.querySelectorAll('[data-search-input]');
            searchInputs.forEach(input => {
                input.addEventListener('input', this.debounce((e) => {
                    const query = e.target.value.trim();
                    if (query.length > 2) {
                        this.recordBehavior('searches', {
                            query: query,
                            timestamp: Date.now()
                        });
                    }
                }, 1000));
            });
        }

        recordBehavior(type, data) {
            this.userBehavior[type].push(data);

            // Limit array sizes
            if (this.userBehavior[type].length > 50) {
                this.userBehavior[type] = this.userBehavior[type].slice(-50);
            }

            this.userBehavior.lastActive = Date.now();
            this.saveStoredData('userBehavior', this.userBehavior);
        }

        async loadRecommendations(container) {
            const type = container.dataset.recommendationType || 'similar';
            const productHandle = container.dataset.productHandle;
            const limit = parseInt(container.dataset.limit) || 4;

            try {
                let recommendations;

                switch (type) {
                    case 'similar':
                        recommendations = await this.getSimilarProducts(productHandle, limit);
                        break;
                    case 'frequently-bought':
                        recommendations = await this.getFrequentlyBoughtTogether(productHandle, limit);
                        break;
                    case 'personalized':
                        recommendations = await this.getPersonalizedRecommendations(limit);
                        break;
                    default:
                        recommendations = await this.getPopularProducts(limit);
                }

                if (recommendations && recommendations.length > 0) {
                    this.renderRecommendations(container, recommendations, type);
                }
            } catch (error) {
                console.error('Error loading recommendations:', error);
            }
        }

        async getSimilarProducts(currentHandle, limit) {
            if (!currentHandle) return [];

            try {
                // Get current product data
                const currentProduct = await fetch(`/products/${currentHandle}.js`).then(r => r.json());

                // Get all products from the same collection
                const collectionHandle = currentProduct.collections?.[0]?.handle;
                if (!collectionHandle) return [];

                const response = await fetch(`/collections/${collectionHandle}/products.json?limit=${limit * 2}`);
                const data = await response.json();

                // Filter out current product and apply AI-like scoring
                let products = data.products.filter(p => p.handle !== currentHandle);

                // Score products based on similarity
                products = products.map(product => ({
                    ...product,
                    similarityScore: this.calculateSimilarityScore(currentProduct, product)
                }));

                // Sort by similarity and return top results
                return products
                    .sort((a, b) => b.similarityScore - a.similarityScore)
                    .slice(0, limit);
            } catch (error) {
                console.error('Error fetching similar products:', error);
                return [];
            }
        }

        calculateSimilarityScore(currentProduct, product) {
            let score = 0;

            // Same vendor
            if (currentProduct.vendor === product.vendor) score += 30;

            // Similar price range (within 50%)
            const priceDiff = Math.abs(currentProduct.price - product.price) / currentProduct.price;
            if (priceDiff < 0.5) score += 20;

            // Common tags
            const currentTags = currentProduct.tags || [];
            const productTags = product.tags || [];
            const commonTags = currentTags.filter(tag => productTags.includes(tag));
            score += commonTags.length * 5;

            // Product type
            if (currentProduct.product_type === product.product_type) score += 15;

            return score;
        }

        async getFrequentlyBoughtTogether(productHandle, limit) {
            // Simulate frequently bought together based on user behavior
            const cartData = this.userBehavior.addedToCart;
            const productFrequency = new Map();

            // Count co-occurrences in cart additions
            cartData.forEach(item => {
                if (item.productHandle !== productHandle) {
                    const count = productFrequency.get(item.productHandle) || 0;
                    productFrequency.set(item.productHandle, count + 1);
                }
            });

            // Get top products
            const topHandles = Array.from(productFrequency.entries())
                .sort(([, a], [, b]) => b - a)
                .slice(0, limit)
                .map(([handle]) => handle);

            // Fetch product data
            const products = await Promise.all(
                topHandles.map(async handle => {
                    try {
                        return await fetch(`/products/${handle}.js`).then(r => r.json());
                    } catch (e) {
                        return null;
                    }
                })
            );

            return products.filter(p => p !== null);
        }

        async getPersonalizedRecommendations(limit) {
            const viewedProducts = this.userBehavior.viewedProducts;
            const searches = this.userBehavior.searches;

            // Extract user preferences
            const categories = new Map();
            const vendors = new Map();
            const priceRanges = [];

            // Analyze viewed products
            for (const view of viewedProducts.slice(-10)) {
                try {
                    const product = await fetch(`/products/${view.handle}.js`).then(r => r.json());

                    // Count categories
                    const category = product.product_type;
                    if (category) {
                        categories.set(category, (categories.get(category) || 0) + 1);
                    }

                    // Count vendors
                    const vendor = product.vendor;
                    if (vendor) {
                        vendors.set(vendor, (vendors.get(vendor) || 0) + 1);
                    }

                    // Track price preferences
                    priceRanges.push(product.price);
                } catch (e) {
                    continue;
                }
            }

            // Get preferred category
            const preferredCategory = Array.from(categories.entries())
                .sort(([, a], [, b]) => b - a)[0]?.[0];

            if (!preferredCategory) {
                return this.getPopularProducts(limit);
            }

            // Fetch products from preferred category
            try {
                const response = await fetch(`/collections/all/products.json?limit=50`);
                const data = await response.json();

                let recommendations = data.products
                    .filter(p => p.product_type === preferredCategory)
                    .filter(p => !viewedProducts.some(v => v.handle === p.handle));

                // Score based on user preferences
                recommendations = recommendations.map(product => ({
                    ...product,
                    personalizedScore: this.calculatePersonalizedScore(product, vendors, priceRanges)
                }));

                return recommendations
                    .sort((a, b) => b.personalizedScore - a.personalizedScore)
                    .slice(0, limit);
            } catch (error) {
                console.error('Error fetching personalized recommendations:', error);
                return [];
            }
        }

        calculatePersonalizedScore(product, preferredVendors, priceRanges) {
            let score = 0;

            // Vendor preference
            const vendorScore = preferredVendors.get(product.vendor) || 0;
            score += vendorScore * 10;

            // Price preference (closer to average preferred price)
            if (priceRanges.length > 0) {
                const avgPreferredPrice = priceRanges.reduce((a, b) => a + b, 0) / priceRanges.length;
                const priceDiff = Math.abs(product.price - avgPreferredPrice) / avgPreferredPrice;
                score += Math.max(0, 20 - (priceDiff * 20));
            }

            // Recency bonus for newer products
            const createdAt = new Date(product.created_at);
            const daysSinceCreation = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
            if (daysSinceCreation < 30) {
                score += 10;
            }

            return score;
        }

        async getPopularProducts(limit) {
            try {
                const response = await fetch(`/collections/all/products.json?limit=${limit * 2}&sort_by=best-selling`);
                const data = await response.json();
                return data.products.slice(0, limit);
            } catch (error) {
                console.error('Error fetching popular products:', error);
                return [];
            }
        }

        renderRecommendations(container, products, type) {
            const title = this.getRecommendationTitle(type);

            const html = `
        <div class="ai-recommendations">
          <h3 class="ai-recommendations__title">${title}</h3>
          <div class="ai-recommendations__grid">
            ${products.map(product => this.renderProductCard(product)).join('')}
          </div>
        </div>
      `;

            container.innerHTML = html;
            container.classList.add('loaded');
        }

        renderProductCard(product) {
            const price = this.formatMoney(product.price);
            const comparePrice = product.compare_at_price ? this.formatMoney(product.compare_at_price) : null;

            return `
        <div class="recommendation-card animate-on-scroll" data-animation="fadeInUp">
          <a href="/products/${product.handle}" class="recommendation-card__link">
            <div class="recommendation-card__image">
              <img src="${product.featured_image}" alt="${product.title}" loading="lazy">
              ${product.compare_at_price ? '<span class="recommendation-badge">Sale</span>' : ''}
            </div>
            <div class="recommendation-card__info">
              <h4 class="recommendation-card__title">${product.title}</h4>
              <div class="recommendation-card__price">
                <span class="price">${price}</span>
                ${comparePrice ? `<span class="price--compare">${comparePrice}</span>` : ''}
              </div>
            </div>
          </a>
        </div>
      `;
        }

        getRecommendationTitle(type) {
            const titles = {
                'similar': '✨ You Might Also Like',
                'frequently-bought': '🛒 Frequently Bought Together',
                'personalized': '🎯 Recommended For You',
                'popular': '🔥 Popular Products'
            };
            return titles[type] || 'Recommended Products';
        }

        // Utility functions
        debounce(func, wait) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    clearTimeout(timeout);
                    func.apply(this, args);
                };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        }

        getStoredData(key) {
            try {
                return JSON.parse(localStorage.getItem(key));
            } catch (e) {
                return null;
            }
        }

        saveStoredData(key, data) {
            try {
                localStorage.setItem(key, JSON.stringify(data));
            } catch (e) {
                console.warn('Cannot save to localStorage:', e);
            }
        }

        formatMoney(amount) {
            return `$${(amount / 100).toFixed(2)}`;
        }
    }

    // ===== SMART INVENTORY COUNTDOWN =====
    class SmartInventory {
        constructor() {
            this.elements = document.querySelectorAll('[data-smart-inventory]');
            this.settings = {
                lowStockThreshold: 10,
                urgencyThreshold: 5,
                updateInterval: 30000, // 30 seconds
                simulateRealism: true
            };
            this.init();
        }

        init() {
            this.elements.forEach(element => {
                this.initInventoryWidget(element);
            });
        }

        initInventoryWidget(element) {
            const variantId = element.dataset.variantId;
            const productId = element.dataset.productId;

            if (!variantId && !productId) return;

            // Get inventory data
            this.getInventoryData(variantId, productId)
                .then(data => {
                    this.renderInventoryWidget(element, data);
                    this.startInventoryUpdates(element, data);
                })
                .catch(error => {
                    console.error('Error loading inventory data:', error);
                });
        }

        async getInventoryData(variantId, productId) {
            // Simulate inventory data (in real implementation, fetch from Shopify API)
            const baseStock = Math.floor(Math.random() * 50) + 1;
            const currentViewers = Math.floor(Math.random() * 15) + 1;
            const recentPurchases = Math.floor(Math.random() * 5);

            return {
                variantId,
                productId,
                stock: baseStock,
                originalStock: baseStock,
                currentViewers,
                recentPurchases,
                lastUpdated: Date.now(),
                trend: Math.random() > 0.5 ? 'decreasing' : 'stable'
            };
        }

        renderInventoryWidget(element, data) {
            const { stock, currentViewers, recentPurchases } = data;
            const urgencyLevel = this.getUrgencyLevel(stock);

            const html = `
        <div class="smart-inventory ${urgencyLevel.class}">
          <div class="inventory-main">
            ${this.renderStockIndicator(stock, urgencyLevel)}
          </div>
          <div class="inventory-details">
            ${this.renderViewerCount(currentViewers)}
            ${this.renderRecentActivity(recentPurchases)}
            ${this.renderTrendIndicator(data.trend, stock)}
          </div>
        </div>
      `;

            element.innerHTML = html;
            element.classList.add('inventory-loaded');

            // Add pulse animation for urgent items
            if (urgencyLevel.level === 'critical') {
                element.classList.add('pulse-urgent');
            }
        }

        renderStockIndicator(stock, urgencyLevel) {
            if (stock <= 0) {
                return `
          <div class="stock-indicator stock-out">
            <span class="stock-icon">❌</span>
            <span class="stock-text">Out of Stock</span>
          </div>
        `;
            }

            const percentage = Math.min(100, (stock / this.settings.lowStockThreshold) * 100);

            return `
        <div class="stock-indicator">
          <div class="stock-bar">
            <div class="stock-fill" style="width: ${percentage}%"></div>
          </div>
          <div class="stock-text">
            <span class="stock-count">${stock}</span>
            <span class="stock-label">${urgencyLevel.message}</span>
          </div>
        </div>
      `;
        }

        renderViewerCount(viewers) {
            if (viewers <= 1) return '';

            return `
        <div class="inventory-stat viewers">
          <span class="stat-icon">👀</span>
          <span class="stat-text">${viewers} people viewing this</span>
        </div>
      `;
        }

        renderRecentActivity(purchases) {
            if (purchases === 0) return '';

            const timeFrame = purchases > 3 ? 'last hour' : 'last 2 hours';

            return `
        <div class="inventory-stat recent-sales">
          <span class="stat-icon">🛒</span>
          <span class="stat-text">${purchases} sold in ${timeFrame}</span>
        </div>
      `;
        }

        renderTrendIndicator(trend, stock) {
            if (trend === 'stable' || stock > this.settings.lowStockThreshold) return '';

            const trendInfo = {
                'decreasing': {
                    icon: '📉',
                    text: 'Stock decreasing fast',
                    class: 'trend-down'
                },
                'increasing': {
                    icon: '📈',
                    text: 'Recently restocked',
                    class: 'trend-up'
                }
            };

            const info = trendInfo[trend];
            if (!info) return '';

            return `
        <div class="inventory-stat trend ${info.class}">
          <span class="stat-icon">${info.icon}</span>
          <span class="stat-text">${info.text}</span>
        </div>
      `;
        }

        getUrgencyLevel(stock) {
            if (stock <= 0) {
                return {
                    level: 'out',
                    class: 'urgency-out',
                    message: 'Out of Stock'
                };
            } else if (stock <= this.settings.urgencyThreshold) {
                return {
                    level: 'critical',
                    class: 'urgency-critical',
                    message: `Only ${stock} left!`
                };
            } else if (stock <= this.settings.lowStockThreshold) {
                return {
                    level: 'low',
                    class: 'urgency-low',
                    message: `${stock} in stock`
                };
            } else {
                return {
                    level: 'normal',
                    class: 'urgency-normal',
                    message: 'In Stock'
                };
            }
        }

        startInventoryUpdates(element, data) {
            const interval = setInterval(() => {
                // Simulate stock changes for realism
                if (this.settings.simulateRealism && Math.random() > 0.7) {
                    const change = Math.random() > 0.6 ? -1 : 0; // Usually decreases or stays same
                    data.stock = Math.max(0, data.stock + change);

                    // Update viewers count
                    data.currentViewers = Math.max(1, data.currentViewers + Math.floor(Math.random() * 3) - 1);

                    // Occasionally update recent purchases
                    if (Math.random() > 0.8) {
                        data.recentPurchases = Math.max(0, data.recentPurchases + 1);
                    }

                    this.renderInventoryWidget(element, data);
                }
            }, this.settings.updateInterval);

            // Clean up interval when element is removed
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    mutation.removedNodes.forEach((node) => {
                        if (node === element || node.contains?.(element)) {
                            clearInterval(interval);
                            observer.disconnect();
                        }
                    });
                });
            });

            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        }
    }

    // ===== COLOR PALETTE GENERATOR =====
    class ColorPaletteGenerator {
        constructor() {
            this.triggers = document.querySelectorAll('[data-color-palette-generator]');
            this.canvas = document.createElement('canvas');
            this.ctx = this.canvas.getContext('2d');
            this.init();
        }

        init() {
            this.triggers.forEach(trigger => {
                trigger.addEventListener('click', (e) => {
                    const imageUrl = e.target.dataset.imageUrl || e.target.closest('[data-image-url]')?.dataset.imageUrl;
                    if (imageUrl) {
                        this.generatePalette(imageUrl, trigger);
                    }
                });
            });
        }

        async generatePalette(imageUrl, triggerElement) {
            try {
                // Show loading state
                this.showLoading(triggerElement);

                // Load and analyze image
                const colors = await this.extractColorsFromImage(imageUrl);
                const palette = this.createHarmoniousPalette(colors);

                // Display palette
                this.displayPalette(palette, triggerElement);

            } catch (error) {
                console.error('Error generating color palette:', error);
                this.showError(triggerElement);
            }
        }

        async extractColorsFromImage(imageUrl) {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.crossOrigin = 'anonymous';

                img.onload = () => {
                    // Set canvas size
                    this.canvas.width = img.width;
                    this.canvas.height = img.height;

                    // Draw image
                    this.ctx.drawImage(img, 0, 0);

                    // Get image data
                    const imageData = this.ctx.getImageData(0, 0, img.width, img.height);
                    const colors = this.analyzeImageData(imageData);

                    resolve(colors);
                };

                img.onerror = reject;
                img.src = imageUrl;
            });
        }

        analyzeImageData(imageData) {
            const data = imageData.data;
            const colorMap = new Map();
            const sampleRate = 10; // Sample every 10th pixel for performance

            for (let i = 0; i < data.length; i += 4 * sampleRate) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                const a = data[i + 3];

                // Skip transparent pixels
                if (a < 128) continue;

                // Skip very light or very dark pixels
                const brightness = (r + g + b) / 3;
                if (brightness < 30 || brightness > 225) continue;

                // Quantize colors to reduce noise
                const quantizedR = Math.round(r / 32) * 32;
                const quantizedG = Math.round(g / 32) * 32;
                const quantizedB = Math.round(b / 32) * 32;

                const colorKey = `${quantizedR},${quantizedG},${quantizedB}`;
                const count = colorMap.get(colorKey) || 0;
                colorMap.set(colorKey, count + 1);
            }

            // Get most frequent colors
            const sortedColors = Array.from(colorMap.entries())
                .sort(([, a], [, b]) => b - a)
                .slice(0, 20) // Top 20 colors
                .map(([color]) => {
                    const [r, g, b] = color.split(',').map(Number);
                    return { r, g, b };
                });

            return this.clusterSimilarColors(sortedColors);
        }

        clusterSimilarColors(colors) {
            // Group similar colors together
            const clusters = [];
            const threshold = 50; // Color difference threshold

            colors.forEach(color => {
                let addedToCluster = false;

                for (let cluster of clusters) {
                    const representative = cluster[0];
                    const distance = this.colorDistance(color, representative);

                    if (distance < threshold) {
                        cluster.push(color);
                        addedToCluster = true;
                        break;
                    }
                }

                if (!addedToCluster) {
                    clusters.push([color]);
                }
            });

            // Get representative color from each cluster
            return clusters.map(cluster => {
                const avgR = cluster.reduce((sum, c) => sum + c.r, 0) / cluster.length;
                const avgG = cluster.reduce((sum, c) => sum + c.g, 0) / cluster.length;
                const avgB = cluster.reduce((sum, c) => sum + c.b, 0) / cluster.length;

                return {
                    r: Math.round(avgR),
                    g: Math.round(avgG),
                    b: Math.round(avgB)
                };
            }).slice(0, 5); // Top 5 color clusters
        }

        colorDistance(color1, color2) {
            // Euclidean distance in RGB space
            const dr = color1.r - color2.r;
            const dg = color1.g - color2.g;
            const db = color1.b - color2.b;

            return Math.sqrt(dr * dr + dg * dg + db * db);
        }

        createHarmoniousPalette(dominantColors) {
            if (dominantColors.length === 0) {
                return this.getDefaultPalette();
            }

            const baseColor = dominantColors[0];
            const baseHsl = this.rgbToHsl(baseColor.r, baseColor.g, baseColor.b);

            // Generate complementary and analogous colors
            const palette = [
                baseColor, // Primary color
                this.generateComplementary(baseHsl),
                this.generateAnalogous(baseHsl, 30),
                this.generateAnalogous(baseHsl, -30),
                this.generateTriadic(baseHsl, 120)
            ];

            // Add accent colors from dominant colors
            if (dominantColors.length > 1) {
                palette.push(dominantColors[1]);
            }

            return palette.map(color => ({
                ...color,
                hex: this.rgbToHex(color.r, color.g, color.b),
                name: this.getColorName(color)
            }));
        }

        generateComplementary(hsl) {
            const complementaryH = (hsl.h + 180) % 360;
            const rgb = this.hslToRgb(complementaryH, hsl.s, hsl.l);
            return { r: rgb.r, g: rgb.g, b: rgb.b };
        }

        generateAnalogous(hsl, offset) {
            const analogousH = (hsl.h + offset + 360) % 360;
            const rgb = this.hslToRgb(analogousH, hsl.s, hsl.l);
            return { r: rgb.r, g: rgb.g, b: rgb.b };
        }

        generateTriadic(hsl, offset) {
            const triadicH = (hsl.h + offset) % 360;
            const rgb = this.hslToRgb(triadicH, hsl.s * 0.8, hsl.l);
            return { r: rgb.r, g: rgb.g, b: rgb.b };
        }

        rgbToHsl(r, g, b) {
            r /= 255;
            g /= 255;
            b /= 255;

            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            let h, s, l = (max + min) / 2;

            if (max === min) {
                h = s = 0; // achromatic
            } else {
                const d = max - min;
                s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

                switch (max) {
                    case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                    case g: h = (b - r) / d + 2; break;
                    case b: h = (r - g) / d + 4; break;
                }
                h /= 6;
            }

            return { h: h * 360, s: s * 100, l: l * 100 };
        }

        hslToRgb(h, s, l) {
            h /= 360;
            s /= 100;
            l /= 100;

            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1 / 6) return p + (q - p) * 6 * t;
                if (t < 1 / 2) return q;
                if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
                return p;
            };

            let r, g, b;

            if (s === 0) {
                r = g = b = l; // achromatic
            } else {
                const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
                const p = 2 * l - q;
                r = hue2rgb(p, q, h + 1 / 3);
                g = hue2rgb(p, q, h);
                b = hue2rgb(p, q, h - 1 / 3);
            }

            return {
                r: Math.round(r * 255),
                g: Math.round(g * 255),
                b: Math.round(b * 255)
            };
        }

        rgbToHex(r, g, b) {
            return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
        }

        getColorName(color) {
            // Simplified color naming based on hue and lightness
            const hsl = this.rgbToHsl(color.r, color.g, color.b);
            const hue = hsl.h;
            const lightness = hsl.l;

            let baseName;
            if (hue < 15 || hue >= 345) baseName = 'Red';
            else if (hue < 45) baseName = 'Orange';
            else if (hue < 75) baseName = 'Yellow';
            else if (hue < 105) baseName = 'Yellow-Green';
            else if (hue < 135) baseName = 'Green';
            else if (hue < 165) baseName = 'Blue-Green';
            else if (hue < 195) baseName = 'Cyan';
            else if (hue < 225) baseName = 'Blue';
            else if (hue < 255) baseName = 'Blue-Purple';
            else if (hue < 285) baseName = 'Purple';
            else if (hue < 315) baseName = 'Red-Purple';
            else baseName = 'Pink';

            // Add lightness modifier
            if (lightness < 25) return `Dark ${baseName}`;
            else if (lightness < 40) return baseName;
            else if (lightness > 80) return `Light ${baseName}`;
            else if (lightness > 60) return `Pale ${baseName}`;

            return baseName;
        }

        getDefaultPalette() {
            return [
                { r: 26, g: 26, b: 46, hex: '#1a1a2e', name: 'Deep Navy' },
                { r: 22, g: 33, b: 62, hex: '#16213e', name: 'Rich Blue' },
                { r: 233, g: 69, b: 96, hex: '#e94560', name: 'Premium Red' },
                { r: 245, g: 200, b: 66, hex: '#f5c842', name: 'Luxury Gold' },
                { r: 248, g: 249, b: 250, hex: '#f8f9fa', name: 'Clean White' }
            ];
        }

        showLoading(element) {
            const container = element.closest('[data-palette-container]') || element.parentElement;
            container.innerHTML = `
        <div class="color-palette-loading">
          <div class="loading-spinner"></div>
          <p>Generating color palette...</p>
        </div>
      `;
        }

        showError(element) {
            const container = element.closest('[data-palette-container]') || element.parentElement;
            container.innerHTML = `
        <div class="color-palette-error">
          <p>Unable to generate palette</p>
        </div>
      `;
        }

        displayPalette(palette, triggerElement) {
            const container = triggerElement.closest('[data-palette-container]') || triggerElement.parentElement;

            const paletteHTML = `
        <div class="color-palette-result">
          <h4>Generated Color Palette</h4>
          <div class="color-swatches">
            ${palette.map((color, index) => `
              <div class="color-swatch" data-color="${color.hex}">
                <div class="swatch-color" style="background-color: ${color.hex}"></div>
                <div class="swatch-info">
                  <span class="swatch-name">${color.name}</span>
                  <span class="swatch-hex">${color.hex.toUpperCase()}</span>
                </div>
              </div>
            `).join('')}
          </div>
          <div class="palette-actions">
            <button class="button button--small" data-copy-palette>Copy All Colors</button>
            <button class="button button--small button--secondary" data-apply-palette>Apply to Theme</button>
          </div>
        </div>
      `;

            container.innerHTML = paletteHTML;

            // Add event listeners
            container.querySelector('[data-copy-palette]')?.addEventListener('click', () => {
                this.copyPalette(palette);
            });

            container.querySelector('[data-apply-palette]')?.addEventListener('click', () => {
                this.applyPaletteToTheme(palette);
            });

            // Individual color copy
            container.querySelectorAll('.color-swatch').forEach(swatch => {
                swatch.addEventListener('click', () => {
                    const color = swatch.dataset.color;
                    this.copyToClipboard(color);
                    this.showCopyFeedback(swatch);
                });
            });
        }

        copyPalette(palette) {
            const colorString = palette.map(c => `${c.name}: ${c.hex}`).join('\n');
            this.copyToClipboard(colorString);

            // Show notification
            this.showNotification('Color palette copied to clipboard!');
        }

        applyPaletteToTheme(palette) {
            // Apply colors to CSS custom properties
            const root = document.documentElement;

            if (palette[0]) root.style.setProperty('--color-primary', palette[0].hex);
            if (palette[1]) root.style.setProperty('--color-secondary', palette[1].hex);
            if (palette[2]) root.style.setProperty('--color-accent', palette[2].hex);
            if (palette[3]) root.style.setProperty('--color-gold', palette[3].hex);

            this.showNotification('Color palette applied to theme!');

            // Save to localStorage for persistence
            try {
                localStorage.setItem('customPalette', JSON.stringify(palette));
            } catch (e) {
                console.warn('Cannot save palette to localStorage');
            }
        }

        copyToClipboard(text) {
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text);
            } else {
                // Fallback for older browsers
                const textArea = document.createElement('textarea');
                textArea.value = text;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
            }
        }

        showCopyFeedback(element) {
            const feedback = document.createElement('div');
            feedback.className = 'copy-feedback';
            feedback.textContent = 'Copied!';

            element.appendChild(feedback);

            setTimeout(() => {
                feedback.remove();
            }, 1500);
        }

        showNotification(message) {
            const notification = document.createElement('div');
            notification.className = 'palette-notification';
            notification.textContent = message;

            document.body.appendChild(notification);

            setTimeout(() => {
                notification.classList.add('show');
            }, 100);

            setTimeout(() => {
                notification.classList.remove('show');
                setTimeout(() => notification.remove(), 300);
            }, 3000);
        }
    }

    // ===== ADVANCED PRODUCT FILTERS =====
    class AdvancedFilters {
        constructor() {
            this.container = document.querySelector('[data-advanced-filters]');
            this.productGrid = document.querySelector('[data-products-grid]');
            this.filters = new Map();
            this.products = [];
            this.filteredProducts = [];
            this.init();
        }

        init() {
            if (!this.container || !this.productGrid) return;

            this.loadProducts();
            this.initializeFilters();
            this.setupEventListeners();
        }

        async loadProducts() {
            try {
                // Load products from current collection or all products
                const collectionHandle = this.container.dataset.collection || 'all';
                const response = await fetch(`/collections/${collectionHandle}/products.json?limit=250`);
                const data = await response.json();

                this.products = data.products;
                this.filteredProducts = [...this.products];
                this.generateDynamicFilters();

            } catch (error) {
                console.error('Error loading products for filters:', error);
            }
        }

        generateDynamicFilters() {
            const filters = {
                price: this.generatePriceFilter(),
                vendor: this.generateVendorFilter(),
                product_type: this.generateTypeFilter(),
                tags: this.generateTagsFilter(),
                availability: this.generateAvailabilityFilter()
            };

            this.renderFilters(filters);
        }

        generatePriceFilter() {
            const prices = this.products.map(p => p.price).filter(p => p > 0);
            const minPrice = Math.min(...prices);
            const maxPrice = Math.max(...prices);

            return {
                type: 'range',
                label: 'Price Range',
                min: minPrice / 100,
                max: maxPrice / 100,
                current: { min: minPrice / 100, max: maxPrice / 100 }
            };
        }

        generateVendorFilter() {
            const vendors = [...new Set(this.products.map(p => p.vendor).filter(v => v))];

            return {
                type: 'checkbox',
                label: 'Brand',
                options: vendors.map(vendor => ({
                    value: vendor,
                    label: vendor,
                    count: this.products.filter(p => p.vendor === vendor).length
                }))
            };
        }

        generateTypeFilter() {
            const types = [...new Set(this.products.map(p => p.product_type).filter(t => t))];

            return {
                type: 'checkbox',
                label: 'Product Type',
                options: types.map(type => ({
                    value: type,
                    label: type,
                    count: this.products.filter(p => p.product_type === type).length
                }))
            };
        }

        generateTagsFilter() {
            const allTags = this.products.reduce((tags, product) => {
                if (product.tags) {
                    product.tags.forEach(tag => {
                        tags.set(tag, (tags.get(tag) || 0) + 1);
                    });
                }
                return tags;
            }, new Map());

            // Get most common tags (limit to top 15)
            const popularTags = Array.from(allTags.entries())
                .sort(([, a], [, b]) => b - a)
                .slice(0, 15)
                .map(([tag, count]) => ({
                    value: tag,
                    label: tag,
                    count
                }));

            return {
                type: 'checkbox',
                label: 'Tags',
                options: popularTags
            };
        }

        generateAvailabilityFilter() {
            return {
                type: 'checkbox',
                label: 'Availability',
                options: [
                    {
                        value: 'available',
                        label: 'In Stock',
                        count: this.products.filter(p => p.available).length
                    },
                    {
                        value: 'unavailable',
                        label: 'Out of Stock',
                        count: this.products.filter(p => !p.available).length
                    }
                ]
            };
        }

        renderFilters(filters) {
            const filtersHTML = Object.entries(filters).map(([key, filter]) => {
                return this.renderFilter(key, filter);
            }).join('');

            this.container.innerHTML = `
        <div class="advanced-filters">
          <div class="filters-header">
            <h3>Filters</h3>
            <button class="clear-filters" data-clear-filters>Clear All</button>
          </div>
          <div class="filters-content">
            ${filtersHTML}
          </div>
        </div>
      `;
        }

        renderFilter(key, filter) {
            switch (filter.type) {
                case 'range':
                    return this.renderRangeFilter(key, filter);
                case 'checkbox':
                    return this.renderCheckboxFilter(key, filter);
                default:
                    return '';
            }
        }

        renderRangeFilter(key, filter) {
            return `
        <div class="filter-group" data-filter="${key}">
          <h4 class="filter-title">${filter.label}</h4>
          <div class="range-filter">
            <div class="range-inputs">
              <input type="number" 
                     class="range-input" 
                     data-range="min"
                     placeholder="Min" 
                     min="${filter.min}" 
                     max="${filter.max}"
                     value="${filter.current.min}">
              <span class="range-separator">-</span>
              <input type="number" 
                     class="range-input" 
                     data-range="max"
                     placeholder="Max" 
                     min="${filter.min}" 
                     max="${filter.max}"
                     value="${filter.current.max}">
            </div>
            <div class="range-slider">
              <input type="range" 
                     class="range-slider-input" 
                     data-range="min"
                     min="${filter.min}" 
                     max="${filter.max}"
                     value="${filter.current.min}" 
                     step="1">
              <input type="range" 
                     class="range-slider-input" 
                     data-range="max"
                     min="${filter.min}" 
                     max="${filter.max}"
                     value="${filter.current.max}" 
                     step="1">
            </div>
          </div>
        </div>
      `;
        }

        renderCheckboxFilter(key, filter) {
            return `
        <div class="filter-group" data-filter="${key}">
          <h4 class="filter-title">${filter.label}</h4>
          <div class="checkbox-filter">
            ${filter.options.map(option => `
              <label class="filter-option">
                <input type="checkbox" 
                       class="filter-checkbox" 
                       value="${option.value}"
                       data-filter="${key}">
                <span class="filter-label">
                  ${option.label}
                  <span class="filter-count">(${option.count})</span>
                </span>
              </label>
            `).join('')}
          </div>
        </div>
      `;
        }

        setupEventListeners() {
            // Clear filters button
            this.container.addEventListener('click', (e) => {
                if (e.target.matches('[data-clear-filters]')) {
                    this.clearAllFilters();
                }
            });

            // Checkbox filters
            this.container.addEventListener('change', (e) => {
                if (e.target.matches('.filter-checkbox')) {
                    this.updateFilters();
                }
            });

            // Range filters
            this.container.addEventListener('input', (e) => {
                if (e.target.matches('.range-input, .range-slider-input')) {
                    this.syncRangeInputs(e.target);
                    this.debounce(() => this.updateFilters(), 300)();
                }
            });
        }

        syncRangeInputs(changedInput) {
            const filterGroup = changedInput.closest('.filter-group');
            const rangeType = changedInput.dataset.range;
            const value = changedInput.value;

            // Sync corresponding input
            const correspondingInput = filterGroup.querySelector(
                `.range-${changedInput.classList.contains('range-input') ? 'slider-input' : 'input'}[data-range="${rangeType}"]`
            );

            if (correspondingInput) {
                correspondingInput.value = value;
            }
        }

        updateFilters() {
            this.collectActiveFilters();
            this.applyFilters();
            this.updateProductGrid();
            this.updateFilterCounts();
        }

        collectActiveFilters() {
            this.filters.clear();

            // Collect checkbox filters
            this.container.querySelectorAll('.filter-checkbox:checked').forEach(checkbox => {
                const filterType = checkbox.dataset.filter;
                const value = checkbox.value;

                if (!this.filters.has(filterType)) {
                    this.filters.set(filterType, []);
                }
                this.filters.get(filterType).push(value);
            });

            // Collect range filters
            this.container.querySelectorAll('.filter-group[data-filter]').forEach(group => {
                const filterType = group.dataset.filter;
                const minInput = group.querySelector('.range-input[data-range="min"]');
                const maxInput = group.querySelector('.range-input[data-range="max"]');

                if (minInput && maxInput) {
                    const min = parseFloat(minInput.value) || 0;
                    const max = parseFloat(maxInput.value) || Infinity;

                    this.filters.set(filterType, { min, max });
                }
            });
        }

        applyFilters() {
            this.filteredProducts = this.products.filter(product => {
                return this.matchesAllFilters(product);
            });
        }

        matchesAllFilters(product) {
            for (let [filterType, filterValue] of this.filters) {
                if (!this.matchesFilter(product, filterType, filterValue)) {
                    return false;
                }
            }
            return true;
        }

        matchesFilter(product, filterType, filterValue) {
            switch (filterType) {
                case 'price':
                    const price = product.price / 100;
                    return price >= filterValue.min && price <= filterValue.max;

                case 'vendor':
                    return filterValue.includes(product.vendor);

                case 'product_type':
                    return filterValue.includes(product.product_type);

                case 'tags':
                    return product.tags && product.tags.some(tag => filterValue.includes(tag));

                case 'availability':
                    if (filterValue.includes('available') && filterValue.includes('unavailable')) {
                        return true; // Both selected, show all
                    }
                    return (filterValue.includes('available') && product.available) ||
                        (filterValue.includes('unavailable') && !product.available);

                default:
                    return true;
            }
        }

        updateProductGrid() {
            const productsHTML = this.filteredProducts.map(product => {
                return this.renderProductCard(product);
            }).join('');

            this.productGrid.innerHTML = productsHTML;

            // Show/hide no results message
            if (this.filteredProducts.length === 0) {
                this.productGrid.innerHTML = `
          <div class="no-results">
            <h3>No products found</h3>
            <p>Try adjusting your filters to see more results.</p>
            <button class="button button--primary" data-clear-filters>Clear Filters</button>
          </div>
        `;
            }
        }

        renderProductCard(product) {
            // Use the same product card template as the main theme
            const price = (product.price / 100).toFixed(2);
            const comparePrice = product.compare_at_price ? (product.compare_at_price / 100).toFixed(2) : null;

            return `
        <div class="product-card animate-on-scroll" data-animation="fadeInUp">
          <div class="product-card__image">
            <img src="${product.featured_image}" alt="${product.title}" loading="lazy">
            ${comparePrice ? '<span class="product-badge product-badge--sale">Sale</span>' : ''}
          </div>
          <div class="product-card__info">
            <h3 class="product-card__title">
              <a href="/products/${product.handle}">${product.title}</a>
            </h3>
            <div class="product-card__price">
              <span class="price">${price}</span>
              ${comparePrice ? `<span class="price--compare">${comparePrice}</span>` : ''}
            </div>
          </div>
        </div>
      `;
        }

        updateFilterCounts() {
            // Update counts based on current filter results
            // This would recalculate how many products match each remaining filter option
            // Implementation depends on specific requirements
        }

        clearAllFilters() {
            // Reset all filter inputs
            this.container.querySelectorAll('.filter-checkbox').forEach(cb => cb.checked = false);
            this.container.querySelectorAll('.range-input').forEach(input => {
                const filterGroup = input.closest('.filter-group');
                const filterType = filterGroup.dataset.filter;
                const rangeType = input.dataset.range;

                if (filterType === 'price') {
                    const filter = this.generatePriceFilter();
                    input.value = rangeType === 'min' ? filter.min : filter.max;
                }
            });

            this.filters.clear();
            this.filteredProducts = [...this.products];
            this.updateProductGrid();
        }

        debounce(func, wait) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    clearTimeout(timeout);
                    func.apply(this, args);
                };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        }
    }

    // ===== INITIALIZE PREMIUM FEATURES =====
    document.addEventListener('DOMContentLoaded', () => {
        // Initialize all premium features
        window.premiumFeatures = {
            product3DViewer: new Product3DViewer(),
            aiRecommendations: new AIRecommendations(),
            smartInventory: new SmartInventory(),
            colorPaletteGenerator: new ColorPaletteGenerator(),
            advancedFilters: new AdvancedFilters()
        };

        console.log('Premium features initialized successfully!');

        // Dispatch event for other scripts to know premium features are ready
        document.dispatchEvent(new CustomEvent('premiumFeatures:loaded', {
            detail: window.premiumFeatures
        }));
    });

})();