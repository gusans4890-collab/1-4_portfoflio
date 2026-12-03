const deploymentUrls = {
    "1-1_Marshall": "https://gusans4890-collab.github.io/1-1_Marshall/",
    "1-2_Marshall": "https://gusans4890-collab.github.io/1-2_Marshall/",
    "1-3_car": "https://gusans4890-collab.github.io/1-3_car/",
    "14_MovieSite": "https://gusans4890-collab.github.io/14_MovieSite/",
    "15_DessertReact": "https://15-dessert-react.vercel.app",
    "17_Mountain-React": "https://17mountain.vercel.app",
    "1_hug": "https://gusans4890-collab.github.io/1_hug/",
    "3_SKINRx": "https://gusans4890-collab.github.io/3_SKINRx/",
    "8_DeltaAir": "https://gusans4890-collab.github.io/8_DeltaAir/",
    on_and_on: "https://gusans4890-collab.github.io/on_and_on/",
};
const websiteEntries = [
    ["1-2_Marshall", "Marshall", "브랜드 웹", "헤드폰과 스피커 컬렉션을 중심으로 구성한 Marshall 웹사이트입니다."],
    ["1-3_car", "차고", "자동차", "자동차를 좋아하는 사람들을 위한 웹사이트입니다."],
    ["17_Mountain-React", "Mountain", "React", "산을 주제로 만든 React 웹사이트입니다."],
    ["15_DessertReact", "Dessert", "React", "디저트를 주제로 만든 React 웹사이트입니다."],

    ["14_MovieSite", "Movie Site", "영화", "메가박스를 주제로 제작한 영화 사이트입니다."],
    ["on_and_on", "On & On", "패션", "온앤온 패션 브랜드 웹 디자인입니다."],
    ["3_SKINRx", "SKINRx", "뷰티", "스킨알엑스를 주제로 제작한 뷰티 웹사이트입니다."],
    ["1_hug", "HUG", "공공기관", "주택도시보증공사를 주제로 제작한 웹사이트입니다."],
    ["8_DeltaAir", "Delta Air", "항공", "델타항공을 주제로 제작한 웹사이트입니다."],
];
const projects = websiteEntries.map(([id, title, category, description]) => ({
    id,
    title,
    category,
    description,
    repo: "https://github.com/gusans4890-collab/" + id,
    url: deploymentUrls[id],
    image: id === "15_DessertReact" ? "assets/sites/dessert-screen.png" : "assets/sites/" + id + ".jpg",
}));
