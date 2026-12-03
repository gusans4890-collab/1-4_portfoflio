const works = [
    {
        slug: "tamburins",
        name: "TAMBURINS",
        room: "일러스트",
        file: "템버린즈.jpg",
        id: "1qUvHNdKoYDvtqT19fj5FDJQO_WJnpVxo",
        original: "https://drive.google.com/file/d/1qUvHNdKoYDvtqT19fj5FDJQO_WJnpVxo/view?usp=drivesdk",
        source: "01. 일러스트레이터/템버린즈.jpg",
        kind: "image",
        src: "assets/tamburins.jpg",
        poster: "assets/tamburins.jpg",
    },
    {
        slug: "event",
        name: "Bowers & Wilkins",
        room: "이벤트",
        file: "이벤트 페이지 - B&W-최종-최종완성.jpg",
        id: "1n3XuvzWPnP8kkl7v4e1uNvj0AhFNlEhx",
        original: "https://drive.google.com/file/d/1n3XuvzWPnP8kkl7v4e1uNvj0AhFNlEhx/view?usp=drivesdk",
        source: "05. 이벤트 페이지/이벤트 페이지 - B&W-최종-최종완성.jpg",
        kind: "image",
        src: "assets/event.jpg",
        poster: "assets/event-frame-1.jpg",
    },
    {
        slug: "banner1",
        name: "네이버페이 커넥트",
        room: "배너",
        file: "배너디자인1- 네이버-수정.jpg",
        id: "1a9qSmR6MXIf9t2cWkDHGv1i-5tSe7nRb",
        original: "https://drive.google.com/file/d/1a9qSmR6MXIf9t2cWkDHGv1i-5tSe7nRb/view?usp=drivesdk",
        source: "04. 배너디자인/완성/배너디자인1- 네이버-수정.jpg",
        kind: "image",
        src: "assets/banner1.jpg",
        poster: "assets/banner1.jpg",
    },
    {
        slug: "banner2",
        name: "네이버페이",
        room: "배너",
        file: "배너디자인2- 네이버_수정.jpg",
        id: "1QR_w0iiq9-xTu-IBSDHOfD1PsMUpwgRu",
        original: "https://drive.google.com/file/d/1QR_w0iiq9-xTu-IBSDHOfD1PsMUpwgRu/view?usp=drivesdk",
        source: "04. 배너디자인/완성/배너디자인2- 네이버_수정.jpg",
        kind: "image",
        src: "assets/banner2.jpg",
        poster: "assets/banner2.jpg",
    },
    {
        slug: "banner3",
        name: "네이버 멤버십",
        room: "배너",
        file: "배너디자인3- 네이버.jpg",
        id: "1Ee-0sZUQP7x0WLjXrqYRvhJ0RsCbdNtM",
        original: "https://drive.google.com/file/d/1Ee-0sZUQP7x0WLjXrqYRvhJ0RsCbdNtM/view?usp=drivesdk",
        source: "04. 배너디자인/완성/배너디자인3- 네이버.jpg",
        kind: "image",
        src: "assets/banner3.jpg",
        poster: "assets/banner3.jpg",
    },
    {
        slug: "musinsa",
        name: "MUSINSA",
        room: "모션",
        file: "MUSINSA.mp4",
        id: "1uF_RkoDMTJDMUTD8EIZuyJ8tmlZIuocY",
        original: "https://drive.google.com/file/d/1uF_RkoDMTJDMUTD8EIZuyJ8tmlZIuocY/view?usp=drivesdk",
        source: "06. 인트로, 광고, 홍보/완성/MUSINSA.mp4",
        kind: "video",
        src: "media/musinsa.mp4",
        poster: "media/musinsa.jpg",
    },
    {
        slug: "chatgpt",
        name: "ChatGPT",
        room: "모션",
        file: "ChatGPT.mp4",
        id: "1eUPyMtgrax2dB7IyK4n6EWD_Kcz3W-td",
        original: "https://drive.google.com/file/d/1eUPyMtgrax2dB7IyK4n6EWD_Kcz3W-td/view?usp=drivesdk",
        source: "06. 인트로, 광고, 홍보/완성/ChatGPT.mp4",
        kind: "video",
        src: "media/chatgpt.mp4",
        poster: "media/chatgpt.jpg",
    },
    {
        slug: "tesla",
        name: "Tesla",
        room: "모션",
        file: "Tesla.mp4",
        id: "1ZCOjjWM9hH9mrRtK3Wt97t4bgNYUX23e",
        original: "https://drive.google.com/file/d/1ZCOjjWM9hH9mrRtK3Wt97t4bgNYUX23e/view?usp=drivesdk",
        source: "06. 인트로, 광고, 홍보/완성/Tesla.mp4",
        kind: "video",
        src: "media/tesla.mp4",
        poster: "media/tesla.jpg",
    },
    {
        slug: "team",
        name: "팀 프로젝트",
        room: "모션",
        file: "최종 완성.mp4",
        id: "1p1U3j5hk4mNborekZvobqHGPfihBl-mS",
        original: "https://drive.google.com/file/d/1p1U3j5hk4mNborekZvobqHGPfihBl-mS/view?usp=drivesdk",
        source: "팀 프로젝트 완성본/영상 프로젝트/최종 완성.mp4",
        kind: "video",
        src: "media/team.mp4",
        poster: "media/team.jpg",
    },
    {
        slug: "arang",
        name: "아랑",
        room: "모션",
        file: "아랑 자막.mp4",
        id: "11xvF3RR5JZMOc5vKqT1aBAkGiC2_DPos",
        original: "https://drive.google.com/file/d/11xvF3RR5JZMOc5vKqT1aBAkGiC2_DPos/view?usp=drivesdk",
        source: "00. 장현문/아랑 자막.mp4",
        kind: "video",
        src: "media/arang.mp4",
        poster: "media/arang.png",
    },
    {
        slug: "hand",
        name: "HAND",
        room: "모션",
        file: "HAND.mp4",
        source: "모션 그래픽/HAND.mp4",
        kind: "video",
        src: "media/hand.mp4",
        poster: "media/hand.png",
    },
    {
        slug: "lamborghini",
        name: "Lamborghini",
        kind: "image",
        file: "02. 람보르기니 완성",
        room: "아트웍",
        src: "media/lamborghini.jpg",
        poster: "media/lamborghini.jpg",
        id: "1358N7e0P7VJHl1eToaF-KGShD3t3Y-sA",
        original: "https://drive.google.com/file/d/1358N7e0P7VJHl1eToaF-KGShD3t3Y-sA/view?usp=drivesdk",
        source: "02. 아트웍/02. 람보르기니 완성",
    },
    {
        slug: "marshall",
        name: "Marshall",
        kind: "slides",
        file: "Marshall_Portfolio_최종.pptx",
        room: "웹",
        src: "media/marshall.pptx",
        poster: "media/marshall.jpg",
        id: "1O0muh8LU-1GzU4ndhSK_1MwPtwzSFZp9",
        original:
            "https://docs.google.com/presentation/d/1O0muh8LU-1GzU4ndhSK_1MwPtwzSFZp9/edit?usp=drivesdk&ouid=101661610906432451377&rtpof=true&sd=true",
        source: "팀 프로젝트 완성본/웹 프로젝트/Marshall_Portfolio_최종.pptx",
    },
    {
        slug: "short-1",
        name: "선물시장의 영향력",
        room: "미디어",
        file: "1.mp4",
        kind: "video",
        src: "assets/additional/1.mp4",
        poster: "assets/additional/1.jpg",
        source: "미디어 전시관 / 1.mp4",
    },
    {
        slug: "short-2",
        name: "증권맨과 감자탕",
        room: "미디어",
        file: "2.mp4",
        kind: "video",
        src: "assets/additional/2.mp4",
        poster: "assets/additional/2.jpg",
        source: "미디어 전시관 / 2.mp4",
    },
    {
        slug: "short-3",
        name: "증권가 찌라시",
        room: "미디어",
        file: "3(2).mp4",
        kind: "video",
        src: "assets/additional/3(2).mp4",
        poster: "assets/additional/3(2).jpg",
        source: "미디어 전시관 / 3(2).mp4",
    },
    {
        slug: "short-4",
        name: "유령 회사",
        room: "미디어",
        file: "4.mp4",
        kind: "video",
        src: "assets/additional/4.mp4",
        poster: "assets/additional/4.jpg",
        source: "미디어 전시관 / 4.mp4",
    },
    {
        slug: "short-5",
        name: "레버리지 ETF의 함정",
        room: "미디어",
        file: "5.mp4",
        kind: "video",
        src: "assets/additional/5.mp4",
        poster: "assets/additional/5.jpg",
        source: "미디어 전시관 / 5.mp4",
    },
    {
        slug: "short-6",
        name: "하락장에서 돈 버는 법",
        room: "미디어",
        file: "6.mp4",
        kind: "video",
        src: "assets/additional/6.mp4",
        poster: "assets/additional/6.jpg",
        source: "미디어 전시관 / 6.mp4",
    },
    {
        slug: "short-7",
        name: "롤러코스피",
        room: "미디어",
        file: "롤러코스피.mp4",
        kind: "video",
        src: "assets/additional/롤러코스피.mp4",
        poster: "assets/additional/롤러코스피.jpg",
        source: "미디어 전시관 / 롤러코스피.mp4",
    },
    {
        slug: "short-8",
        name: "폭락장의 증권사",
        room: "미디어",
        file: "broker-phone.mp4",
        kind: "video",
        src: "assets/additional/broker-phone.mp4",
        poster: "assets/additional/broker-phone.jpg",
        source: "미디어 전시관 / broker-phone.mp4",
    },
    {
        slug: "short-9",
        name: "꼭대기에 탄 개미",
        room: "미디어",
        file: "fomo-phone.mp4",
        kind: "video",
        src: "assets/additional/fomo-phone.mp4",
        poster: "assets/additional/fomo-phone.jpg",
        source: "미디어 전시관 / fomo-phone.mp4",
    },
    {
        slug: "short-10",
        name: "집 팔고 주식 샀더니",
        room: "미디어",
        file: "house-no-news.mp4",
        kind: "video",
        src: "assets/additional/house-no-news.mp4",
        poster: "assets/additional/house-no-news.jpg",
        source: "미디어 전시관 / house-no-news.mp4",
    },
    {
        slug: "short-11",
        name: "폭락과 식당",
        room: "미디어",
        file: "wealth-short-phone.mp4",
        kind: "video",
        src: "assets/additional/wealth-short-phone.mp4",
        poster: "assets/additional/wealth-short-phone.jpg",
        source: "미디어 전시관 / wealth-short-phone.mp4",
    },
    {
        slug: "short-12",
        name: "사라진 돈의 행방",
        room: "미디어",
        file: "8.mp4",
        kind: "video",
        src: "assets/additional/8.mp4",
        poster: "assets/additional/8.png",
        source: "미디어 전시관 / 8.mp4",
    },
];

function chapterDestination(room) {
    switch (room) {
        case "웹":
            return { chapter: "web", hall: "web", label: "Web", roomLabel: "웹 전시실" };
        case "모션":
            return { chapter: "motion", hall: "cinema", label: "Motion", roomLabel: "모션 전시실" };
        case "미디어":
            return { chapter: "motion", hall: "media", label: "Motion", roomLabel: "숏폼 전시실" };
        default:
            return { chapter: "graphic", hall: "paper", label: "Graphic", roomLabel: "그래픽 전시실" };
    }
}

function attachEventSlideshow(target, image) {
    const frames = [1, 2, 3, 4, 5].map((n) => "assets/event-frame-" + n + ".jpg");
    let timer = null,
        index = 0;
    function stop() {
        clearInterval(timer);
        timer = null;
        index = 0;
        image.getAnimations().forEach((animation) => animation.cancel());
        image.src = frames[0];
    }
    function start() {
        if (timer || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        timer = setInterval(() => {
            if (!target.isConnected || target.closest(".room-view")?.hidden) {
                stop();
                return;
            }
            index = (index + 1) % frames.length;
            image.src = frames[index];
            if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
                image.animate(
                    [
                        { opacity: 0.55, transform: "translateX(12px)" },
                        { opacity: 1, transform: "translateX(0)" },
                    ],
                    { duration: 480, easing: "ease-out" },
                );
        }, 1800);
    }
    target.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "mouse") start();
    });
    target.addEventListener("pointerleave", stop);
    target.addEventListener("focus", start);
    target.addEventListener("blur", stop);
    target.addEventListener("click", stop);
}
