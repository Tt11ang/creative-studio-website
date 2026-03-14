// 性能优化：DOM元素缓存
const DOM = {
    burger: document.querySelector('.burger'),
    navLinks: document.querySelector('.nav-links'),
    links: document.querySelectorAll('.nav-links li'),
    filterButtons: document.querySelectorAll('.portfolio-filter button'),
    portfolioItems: document.querySelectorAll('.portfolio-item'),
    contactForm: document.querySelector('.contact-form'),
    header: document.querySelector('header')
};

// 创建滚动到顶部按钮
function createBackToTopButton() {
    const button = document.createElement('button');
    button.className = 'back-to-top';
    button.innerHTML = '<i class="fas fa-arrow-up"></i>';
    button.setAttribute('aria-label', '滚动到顶部');
    button.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 30px;
        background-color: var(--primary-color);
        color: white;
        border: none;
        border-radius: 50%;
        width: 50px;
        height: 50px;
        font-size: 1.2rem;
        cursor: pointer;
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.3s ease, visibility 0.3s ease, transform 0.3s ease;
        z-index: 999;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
    `;
    document.body.appendChild(button);
    return button;
}

const backToTopButton = createBackToTopButton();

// 工具函数
const utils = {
    // 节流函数 - 优化滚动等高频事件
    throttle: (func, delay) => {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, delay);
            }
        };
    },
    // 防抖函数 - 优化搜索等输入事件
    debounce: (func, delay) => {
        let debounceTimer;
        return function() {
            const args = arguments;
            const context = this;
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => func.apply(context, args), delay);
        };
    },
    // 安全的DOM操作
    safeDOM: {
        addClass: (element, className) => {
            if (element && typeof element.classList.add === 'function') {
                element.classList.add(className);
            }
        },
        removeClass: (element, className) => {
            if (element && typeof element.classList.remove === 'function') {
                element.classList.remove(className);
            }
        },
        toggleClass: (element, className) => {
            if (element && typeof element.classList.toggle === 'function') {
                element.classList.toggle(className);
            }
        }
    }
};

// 导航菜单功能
function initNavigation() {
    if (DOM.burger && DOM.navLinks) {
        DOM.burger.addEventListener('click', () => {
            // 切换导航菜单
            utils.safeDOM.toggleClass(DOM.navLinks, 'active');
            utils.safeDOM.toggleClass(DOM.burger, 'toggle');
            
            // 更新ARIA属性
            const isExpanded = DOM.burger.getAttribute('aria-expanded') === 'true';
            DOM.burger.setAttribute('aria-expanded', !isExpanded);
            DOM.navLinks.setAttribute('aria-hidden', isExpanded);
            
            // 动画效果
            DOM.links.forEach((link, index) => {
                if (link.style.animation) {
                    link.style.animation = '';
                } else {
                    link.style.animation = `navLinkFade 0.5s ease forwards ${index / 7 + 0.3}s`;
                }
            });
        });
    }
}

// 平滑滚动功能
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 70,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// 作品筛选功能
function initPortfolioFilter() {
    if (DOM.filterButtons.length > 0 && DOM.portfolioItems.length > 0) {
        DOM.filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                // 移除所有按钮的active类
                DOM.filterButtons.forEach(btn => utils.safeDOM.removeClass(btn, 'active'));
                // 添加当前按钮的active类
                utils.safeDOM.addClass(button, 'active');
                
                const filter = button.getAttribute('data-filter');
                
                // 优化性能：使用requestAnimationFrame
                requestAnimationFrame(() => {
                    DOM.portfolioItems.forEach(item => {
                        if (filter === 'all' || item.classList.contains(filter)) {
                            item.style.display = 'block';
                            // 添加淡入动画
                            item.style.opacity = '0';
                            item.style.transition = 'opacity 0.3s ease';
                            setTimeout(() => {
                                item.style.opacity = '1';
                            }, 10);
                        } else {
                            item.style.display = 'none';
                        }
                    });
                });
            });
        });
    }
}

// 联系表单功能
function initContactForm() {
    if (DOM.contactForm) {
        // 添加实时验证
        const formInputs = DOM.contactForm.querySelectorAll('input, textarea');
        formInputs.forEach(input => {
            input.addEventListener('blur', function() {
                validateInput(this);
            });
            input.addEventListener('input', function() {
                validateInput(this);
            });
        });
        
        DOM.contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // 表单验证
            let isValid = true;
            formInputs.forEach(input => {
                if (!validateInput(input)) {
                    isValid = false;
                }
            });
            
            if (!isValid) {
                return;
            }
            
            // 模拟表单提交
            const formData = new FormData(this);
            const nameValue = formData.get('name');
            
            // 显示成功消息
            showNotification(`感谢您的留言，${nameValue}！我们会尽快与您联系。`, 'success');
            
            // 重置表单
            this.reset();
            
            // 清除所有验证状态
            formInputs.forEach(input => {
                removeValidationClasses(input);
            });
        });
    }
}

// 验证输入字段
function validateInput(input) {
    const value = input.value.trim();
    const required = input.hasAttribute('required');
    const isEmail = input.type === 'email';
    
    removeValidationClasses(input);
    
    if (required && value === '') {
        setValidationError(input, '此字段为必填项');
        return false;
    }
    
    if (isEmail && value !== '') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
            setValidationError(input, '请输入有效的邮箱地址');
            return false;
        }
    }
    
    if (value !== '') {
        setValidationSuccess(input);
    }
    
    return true;
}

// 设置验证错误
function setValidationError(input, message) {
    input.classList.add('input-error');
    
    let errorElement = input.nextElementSibling;
    if (!errorElement || !errorElement.classList.contains('error-message')) {
        errorElement = document.createElement('div');
        errorElement.className = 'error-message';
        input.parentNode.appendChild(errorElement);
    }
    
    errorElement.textContent = message;
    errorElement.style.cssText = `
        color: #e74c3c;
        font-size: 0.8rem;
        margin-top: 5px;
    `;
}

// 设置验证成功
function setValidationSuccess(input) {
    input.classList.add('input-success');
    
    const errorElement = input.nextElementSibling;
    if (errorElement && errorElement.classList.contains('error-message')) {
        errorElement.remove();
    }
}

// 移除验证类
function removeValidationClasses(input) {
    input.classList.remove('input-error', 'input-success');
    
    const errorElement = input.nextElementSibling;
    if (errorElement && errorElement.classList.contains('error-message')) {
        errorElement.remove();
    }
}

// 显示通知
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 5px;
        color: white;
        font-weight: 500;
        z-index: 10000;
        animation: slideIn 0.3s ease;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
    `;
    
    if (type === 'success') {
        notification.style.backgroundColor = '#27ae60';
    } else if (type === 'error') {
        notification.style.backgroundColor = '#e74c3c';
    } else {
        notification.style.backgroundColor = '#3498db';
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// 添加通知动画
function addNotificationAnimations() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        @keyframes slideOut {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
        
        .input-error {
            border-color: #e74c3c !important;
            box-shadow: 0 0 0 3px rgba(231, 76, 60, 0.1) !important;
        }
        
        .input-success {
            border-color: #27ae60 !important;
            box-shadow: 0 0 0 3px rgba(39, 174, 96, 0.1) !important;
        }
    `;
    document.head.appendChild(style);
}

// 滚动效果
function initScrollEffects() {
    if (DOM.header) {
        window.addEventListener('scroll', utils.throttle(() => {
            if (window.scrollY > 100) {
                DOM.header.style.background = 'rgba(255, 255, 255, 0.95)';
                DOM.header.style.backdropFilter = 'blur(10px)';
                // 显示滚动到顶部按钮
                backToTopButton.style.opacity = '1';
                backToTopButton.style.visibility = 'visible';
            } else {
                DOM.header.style.background = '#fff';
                DOM.header.style.backdropFilter = 'none';
                // 隐藏滚动到顶部按钮
                backToTopButton.style.opacity = '0';
                backToTopButton.style.visibility = 'hidden';
            }
        }, 100));
    }
    
    // 滚动到顶部按钮点击事件
    backToTopButton.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// 页面加载动画
function initPageLoad() {
    window.addEventListener('load', () => {
        document.body.style.opacity = '1';
    });
}

// 添加CSS动画
function initAnimations() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes navLinkFade {
            from {
                opacity: 0;
                transform: translateX(50px);
            }
            to {
                opacity: 1;
                transform: translateX(0);
            }
        }
        
        .burger.toggle .line1 {
            transform: rotate(-45deg) translate(-5px, 6px);
        }
        
        .burger.toggle .line2 {
            opacity: 0;
        }
        
        .burger.toggle .line3 {
            transform: rotate(45deg) translate(-5px, -6px);
        }
    `;
    document.head.appendChild(style);
}

// 初始化所有功能
function initApp() {
    try {
        initNavigation();
        initSmoothScroll();
        initPortfolioFilter();
        initContactForm();
        initScrollEffects();
        initPageLoad();
        initAnimations();
        addNotificationAnimations();
    } catch (error) {
        console.error('初始化应用时出错:', error);
    }
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

// 导出模块（如果需要）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initApp,
        utils
    };
}