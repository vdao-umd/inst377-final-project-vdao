function loadBusImages() {
    const carousel = document.getElementById('busSlides');

    const buses = [
        {url: 'busImages/bus1.jpg', alt: 'A Metrobus on a city street'},
        {url: 'busImages/bus2.jpeg', alt: 'A Metrobus in the middle of DC'},
        {url: 'busImages/bus3.jpg', alt: 'A Metrobus on a city street'},
        {url: 'busImages/bus4.jpeg', alt: 'Riders boarding a MetroBus'},
        {url: 'busImages/bus5.jpg', alt: 'A Metrobus parked'}
    ]

    buses.forEach((bus) => {
        const slide = document.createElement('div');
        slide.setAttribute('class', 'swiper-slide');

        const img = document.createElement('img');
        img.setAttribute('src', bus.url);
        img.setAttribute('alt', bus.alt);

        slide.appendChild(img);
        carousel.appendChild(slide);
    });

    const swiper = new Swiper('.swiper', {
        // Optional parameters
        loop: true,

        // If we need pagination
        pagination: {
            el: '.swiper-pagination',
        },

        // Navigation arrows
        navigation: {
            nextEl: '.swiper-button-next',
            prevEl: '.swiper-button-prev',
        },
        });

}

loadBusImages();