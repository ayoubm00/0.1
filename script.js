document.addEventListener('DOMContentLoaded', () => {
    // --- AOS Animation Init ---
    AOS.init({
        duration: 800,
        once: true,
        offset: 100
    });

    // --- Progress Bar ---
    window.addEventListener('scroll', () => {
        const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = (winScroll / height) * 100;
        document.getElementById('progress-bar').style.width = scrolled + '%';
    });

    // --- Mobile Menu ---
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
        document.body.style.overflow = navMenu.classList.contains('active') ? 'hidden' : 'auto';
    });

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
            document.body.style.overflow = 'auto';
        });
    });

    // --- Back to Top Button ---
    const backToTopBtn = document.getElementById('back-to-top');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            backToTopBtn.classList.add('visible');
        } else {
            backToTopBtn.classList.remove('visible');
        }
    });
    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // --- Animated Counters ---
    const counters = document.querySelectorAll('.counter');
    let countersStarted = false;

    function startCounters() {
        if (countersStarted) return;
        const statsSection = document.querySelector('.stat-section');
        if (!statsSection) return; // إذا لم يكن القسم موجوداً (مثل صفحة الأسعار)
        const rect = statsSection.getBoundingClientRect();
        if (rect.top <= window.innerHeight - 100) {
            countersStarted = true;
            counters.forEach(counter => {
                const target = parseInt(counter.getAttribute('data-target'));
                const duration = 2000;
                const increment = target / (duration / 16);
                let current = 0;

                const updateCounter = () => {
                    current += increment;
                    if (current < target) {
                        counter.innerText = Math.ceil(current);
                        requestAnimationFrame(updateCounter);
                    } else {
                        counter.innerText = target;
                    }
                };
                updateCounter();
            });
        }
    }

    window.addEventListener('scroll', startCounters);

    // --- Swiper Slider (Testimonials) ---
    const swiperElement = document.querySelector('.mySwiper');
    if (swiperElement) { // التأكد من وجود السلايدر في الصفحة
        var swiper = new Swiper(".mySwiper", {
            slidesPerView: 1,
            spaceBetween: 30,
            loop: true,
            autoplay: {
                delay: 3500,
                disableOnInteraction: false,
            },
            pagination: {
                el: ".swiper-pagination",
                clickable: true,
            },
            breakpoints: {
                768: {
                    slidesPerView: 2,
                },
            },
        });
    }

    // --- FAQ Accordion (محسن) ---
    function initFaq() {
        const faqItems = document.querySelectorAll('.faq-item');
        faqItems.forEach(item => {
            const question = item.querySelector('.faq-question');
            if (question) {
                // إزالة أي مستمعين سابقين لتجنب التكرار
                question.removeEventListener('click', handleFaqClick);
                question.addEventListener('click', handleFaqClick);
            }
        });
    }

    function handleFaqClick(e) {
        e.preventDefault();
        const currentItem = this.closest('.faq-item');
        if (!currentItem) return;

        const isActive = currentItem.classList.contains('active');
        const allFaqItems = document.querySelectorAll('.faq-item');

        // إغلاق جميع الأسئلة الأخرى
        allFaqItems.forEach(item => {
            if (item !== currentItem) {
                item.classList.remove('active');
            }
        });

        // تبديل حالة السؤال الحالي
        if (isActive) {
            currentItem.classList.remove('active');
        } else {
            currentItem.classList.add('active');
        }
    }

    // تهيئة الـ FAQ عند تحميل الصفحة
    initFaq();

    // إعادة تهيئة الـ FAQ في حالة وجود تغييرات ديناميكية (اختياري)
    // يمكن إضافة MutationObserver إذا كان هناك محتوى يتم تحميله ديناميكياً
});