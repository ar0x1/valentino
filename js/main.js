(function ($) {
    "use strict";

    /* =========================================================
       VALENTINO X HERO SLIDER (index.html only)
       owl.carousel with autoplay. Hero text animates in CSS from
       the active slide (.owl-item.active). Reduced-motion visitors
       get the static first slide: autoplay and fades are disabled.
    ========================================================= */

    if (!$.fn.owlCarousel || !$('.vx-slider').length) {
        return;
    }

    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    $('.vx-slider').owlCarousel({
        items: 1,
        loop: true,
        autoplay: !reduced,
        autoplayTimeout: 6000,
        autoplayHoverPause: false,
        smartSpeed: reduced ? 0 : 1200,
        animateOut: reduced ? false : 'fadeOut',
        animateIn: reduced ? false : 'fadeIn',
        nav: true,
        dots: true,
        mouseDrag: true,
        touchDrag: true,
        navText: [
            '<i class="fa fa-angle-left" aria-hidden="true"></i>',
            '<i class="fa fa-angle-right" aria-hidden="true"></i>'
        ]
    });

})(jQuery);
