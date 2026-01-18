(function ($) {
	
	"use strict";
	$('.owl-men-item').owlCarousel({
		items:5,
		loop:true,
		dots: true,
		nav: true,
		margin:30,
		  responsive:{
			  0:{
				  items:1
			  },
			  600:{
				  items:2
			  },
			  1000:{
				  items:3
			  }
		 }
	})

	$('.owl-women-item').owlCarousel({
		items:5,
		loop:true,
		dots: true,
		nav: true,
		margin:30,
		  responsive:{
			  0:{
				  items:1
			  },
			  600:{
				  items:2
			  },
			  1000:{
				  items:3
			  }
		 }
	 })

	$('.owl-kid-item').owlCarousel({
		items:5,
		loop:true,
		dots: true,
		nav: true,
		margin:30,
		  responsive:{
			  0:{
				  items:1
			  },
			  600:{
				  items:2
			  },
			  1000:{
				  items:3
			  }
		 }
	 })

	$(window).scroll(function() {
	  var scroll = $(window).scrollTop();
	  var box = $('#top').height();
	  var header = $('header').height();

	  if (scroll >= box - header) {
	    $("header").addClass("background-header");
	  } else {
	    $("header").removeClass("background-header");
	  }
	});
	

	// Window Resize Mobile Menu Fix
	mobileNav();


	// Scroll animation init
	window.sr = new scrollReveal();
	

	// Menu Dropdown Toggle
	if($('.menu-trigger').length){
		$(".menu-trigger").on('click', function() {	
			$(this).toggleClass('active');
			var $nav = $('.header-area .nav.menu-row');
			$nav.toggleClass('open');
			$nav.stop(true, true).slideToggle(200);
		});
	}


	// Menu elevator animation
	$('.scroll-to-section a[href*=\\#]:not([href=\\#])').on('click', function() {
		if (location.pathname.replace(/^\//,'') == this.pathname.replace(/^\//,'') && location.hostname == this.hostname) {
			var target = $(this.hash);
			target = target.length ? target : $('[name=' + this.hash.slice(1) +']');
			if (target.length) {
				var width = $(window).width();
				if(width < 991) {
					$('.menu-trigger').removeClass('active');
					$('.header-area .nav.menu-row').removeClass('open');
				}				
				if (target.offset()) {
					$('html,body').animate({
						scrollTop: (target.offset().top) - 80
					}, 700);
				}
				return false;
			}
		}
	});

	$(document).ready(function () {
	    $(document).on("scroll", onScroll);
	    
	    //smoothscroll
	    $('.scroll-to-section a[href^="#"]').on('click', function (e) {
	        e.preventDefault();
	        $(document).off("scroll");
	        
	        $('.scroll-to-section a').each(function () {
	            $(this).removeClass('active');
	        })
	        $(this).addClass('active');
	      
	        var target = this.hash,
	        menu = target;
	       	var $target = $(target);
	        if (!$target.length) {
	        	return;
	        }
	        $('html, body').stop().animate({
	            scrollTop: ($target.offset().top) - 79
	        }, 500, 'swing', function () {
	            window.location.hash = target;
	            $(document).on("scroll", onScroll);
	        });
	    });
	});

	function onScroll(event){
	    var scrollPos = $(document).scrollTop();
	    $('.nav a').each(function () {
	        var currLink = $(this);
	        var href = currLink.attr("href") || "";
	        if (href.charAt(0) !== "#") {
	        	return;
	        }
	        var refElement = $(href);
	        if (!refElement.length) {
	        	return;
	        }
	        try {
	        	var pos = refElement.position();
	        	if (!pos) {
	        		return;
	        	}
	        	if (pos.top <= scrollPos && pos.top + refElement.height() > scrollPos) {
	            $('.nav ul li a').removeClass("active");
	            currLink.addClass("active");
	        	}
	        	else{
	        		currLink.removeClass("active");
	        	}
	        } catch (e) {
	        	// skip invalid anchors on pages without matching sections
	        	return;
	        }
	    });
	}


	// Page loading animation
	$(window).on('load', function() {
		if($('.cover').length){
			$('.cover').parallax({
				imageSrc: $('.cover').data('image'),
				zIndex: '1'
			});
		}

		$("#preloader").animate({
			'opacity': '0'
		}, 600, function(){
			setTimeout(function(){
				$("#preloader").css("visibility", "hidden").fadeOut();
			}, 300);
		});
	});


	// Window Resize Mobile Menu Fix
	$(window).on('resize', function() {
		mobileNav();
	});


	// Window Resize Mobile Menu Fix
	function mobileNav() {
		var width = $(window).width();
		$('.submenu').on('click', function() {
			if(width < 767) {
				$('.submenu ul').removeClass('active');
				$(this).find('ul').toggleClass('active');
			}
		});

		if (width < 767) {
			$('.header-area .nav.menu-row').removeClass('open').css('display', 'none');
		} else {
			$('.header-area .nav.menu-row').css('display', '');
		}
	}

	$(function(){
		function defianceMobileMenu() {
			if ($(window).width() < 767) {
				$('.header-area .nav.menu-row').hide().removeClass('open');
			} else {
				$('.header-area .nav.menu-row').show();
			}
		}
		defianceMobileMenu();
		$(window).on('resize', defianceMobileMenu);
	});

	// Force hide menu on small screens immediately
	$(function () {
		if ($(window).width() < 767) {
			$('.header-area .nav.menu-row').removeClass('open').css('display', 'none');
		}
	});


})(window.jQuery);
