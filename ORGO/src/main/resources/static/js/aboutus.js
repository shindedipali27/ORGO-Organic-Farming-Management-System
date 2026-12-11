/*

=========================================================

   ORGO ABOUT US PAGE

   File: aboutus.js

=========================================================

*/



document.addEventListener("DOMContentLoaded", function () {



    /* =====================================================

       1. MOBILE NAVBAR

    ===================================================== */



    const menuToggle = document.getElementById("menuToggle");

    const navLinks = document.getElementById("navLinks");



    if (menuToggle && navLinks) {



        const menuIcon = menuToggle.querySelector("i");



        function openMenu() {

            navLinks.classList.add("open");



            menuToggle.setAttribute("aria-expanded", "true");

            menuToggle.setAttribute("aria-label", "Close navigation");



            if (menuIcon) {

                menuIcon.classList.remove("fa-bars");

                menuIcon.classList.add("fa-xmark");

            }

        }



        function closeMenu() {

            navLinks.classList.remove("open");



            menuToggle.setAttribute("aria-expanded", "false");

            menuToggle.setAttribute("aria-label", "Open navigation");



            if (menuIcon) {

                menuIcon.classList.remove("fa-xmark");

                menuIcon.classList.add("fa-bars");

            }

        }



        menuToggle.addEventListener("click", function (event) {

            event.stopPropagation();



            if (navLinks.classList.contains("open")) {

                closeMenu();

            } else {

                openMenu();

            }

        });



        navLinks.querySelectorAll("a").forEach(function (link) {

            link.addEventListener("click", closeMenu);

        });



        document.addEventListener("click", function (event) {

            const navbar = event.target.closest(".about-navbar");



            if (!navbar && navLinks.classList.contains("open")) {

                closeMenu();

            }

        });



        document.addEventListener("keydown", function (event) {

            if (event.key === "Escape") {

                closeMenu();

            }

        });



        window.addEventListener("resize", function () {

            if (window.innerWidth > 900) {

                closeMenu();

            }

        });

    }





    /* =====================================================

       2. AUTOMATIC FOOTER YEAR

    ===================================================== */



    const currentYear = document.getElementById("currentYear");



    if (currentYear) {

        currentYear.textContent = new Date().getFullYear();

    }





    /* =====================================================

       3. SMOOTH SCROLLING

    ===================================================== */



    const internalLinks = document.querySelectorAll('a[href^="#"]');



    internalLinks.forEach(function (link) {



        link.addEventListener("click", function (event) {



            const targetId = link.getAttribute("href");



            if (!targetId || targetId === "#") {

                event.preventDefault();

                return;

            }



            let targetElement = null;



            try {

                targetElement = document.querySelector(targetId);

            } catch (error) {

                return;

            }



            if (targetElement) {

                event.preventDefault();



                const reduceMotion = window.matchMedia(

                    "(prefers-reduced-motion: reduce)"

                ).matches;



                targetElement.scrollIntoView({

                    behavior: reduceMotion ? "auto" : "smooth",

                    block: "start"

                });

            }

        });

    });





    /* =====================================================

       4. ACTIVE ABOUT PAGE NAVIGATION

    ===================================================== */



    const currentPageLinks = document.querySelectorAll(

        ".about-nav-links a"

    );



    currentPageLinks.forEach(function (link) {



        const linkUrl = new URL(link.href, window.location.href);



        const linkPath =

            linkUrl.pathname.replace(/\/+$/, "") || "/";



        const currentPath =

            window.location.pathname.replace(/\/+$/, "") || "/";



        if (

            linkPath === currentPath &&

            linkUrl.origin === window.location.origin

        ) {

            link.classList.add("active");

            link.setAttribute("aria-current", "page");

        } else {

            link.classList.remove("active");

            link.removeAttribute("aria-current");

        }

    });





    /* =====================================================

       5. FOOTER SOCIAL PLACEHOLDER LINKS

    ===================================================== */



    const placeholderLinks = document.querySelectorAll(

        '.footer-socials a[href="#"]'

    );



    placeholderLinks.forEach(function (link) {

        link.addEventListener("click", function (event) {

            event.preventDefault();

        });

    });





    /* =====================================================

       6. ABOUT PAGE IMAGE SLIDER

       Automatic slide change every 3 seconds

       No dots, counter or pause button required

    ===================================================== */



    const slider = document.getElementById("aboutSlider");



    if (slider) {



        const slides = Array.from(

            slider.querySelectorAll(".about-slide")

        );



        const reduceMotionQuery = window.matchMedia(

            "(prefers-reduced-motion: reduce)"

        );



        // Change slide after every 3 seconds.

        const slideInterval = 3000;



        let currentIndex = slides.findIndex(function (slide) {

            return slide.classList.contains("active");

        });



        if (currentIndex < 0) {

            currentIndex = 0;

        }



        let sliderTimer = null;



        if (slides.length > 0) {



            /*

             * Display the selected slide.

             * No slider dots or counters are required.

             */



            function showSlide(index) {



                currentIndex = (index + slides.length) % slides.length;



                slides.forEach(function (slide, slideIndex) {



                    const isActive = slideIndex === currentIndex;



                    slide.classList.toggle("active", isActive);



                    slide.setAttribute(

                        "aria-hidden",

                        String(!isActive)

                    );

                });

            }





            /*

             * Move automatically to the next slide.

             */



            function nextSlide() {

                showSlide(currentIndex + 1);

            }





            /*

             * Stop the existing timer before restarting.

             */



            function stopSlider() {



                if (sliderTimer !== null) {

                    window.clearInterval(sliderTimer);

                    sliderTimer = null;

                }

            }





            /*

             * Start automatic sliding.

             * Respect the user's reduced-motion preference.

             */



            function startSlider() {



                stopSlider();



                if (

                    slides.length < 2 ||

                    reduceMotionQuery.matches

                ) {

                    return;

                }



                sliderTimer = window.setInterval(

                    nextSlide,

                    slideInterval

                );

            }





            /*

             * Handle changes to reduced-motion preferences.

             */



            function handleMotionPreference() {



                if (reduceMotionQuery.matches) {

                    stopSlider();

                } else {

                    startSlider();

                }

            }





            /*

             * Listen for reduced-motion preference changes.

             */



            if (

                typeof reduceMotionQuery.addEventListener === "function"

            ) {

                reduceMotionQuery.addEventListener(

                    "change",

                    handleMotionPreference

                );

            } else if (

                typeof reduceMotionQuery.addListener === "function"

            ) {

                reduceMotionQuery.addListener(handleMotionPreference);

            }





            /*

             * Initialize slider.

             */



            showSlide(currentIndex);

            startSlider();



        }

    }





    /* =====================================================

       7. PAGE INITIALIZATION

    ===================================================== */



    document.body.classList.add("about-page-loaded");



});



/* Home-compatible navbar counters. Does not change About page content logic. */

document.addEventListener("DOMContentLoaded", () => {

    const readArray = (key) => {

        try {

            const value = JSON.parse(localStorage.getItem(key) || "[]");

            return Array.isArray(value) ? value : [];

        } catch (_) { return []; }

    };

    const cartCount = document.getElementById("cart-count");

    const wishlistCount = document.getElementById("wishlist-count");

    if (cartCount) cartCount.textContent = String(readArray("orgo_cart").reduce((sum, item) => sum + Math.max(1, Number(item.quantity) || 1), 0));

    if (wishlistCount) wishlistCount.textContent = String(readArray("orgo_wishlist").length);

});
