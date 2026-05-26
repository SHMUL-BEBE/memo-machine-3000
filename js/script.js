const slidesContainer = document.getElementById('slidesContainer');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const updateBtn = document.getElementById('updateBtn');
const shareBtn = document.getElementById('shareBtn');
const complainBtn = document.getElementById('complainBtn');
const loadingSpinner = document.getElementById('loadingSpinner');
const degradationSpan = document.getElementById('degradationValue');
const boomGif = document.getElementById('boomGif');
const boomSound = document.getElementById('boomSound');
const youDiedOverlay = document.getElementById('youDiedOverlay');
const deathSound = document.getElementById('deathSound');

let memes = [];
let slides = [];
let index = 0;
let degradation = 0;

//настройка
const BUFFER_SIZE = 10;
let cache = [];
let isLoading = false;

let degradationTimer = null;
let secondsOnMeme = 0;

// ЗАГРУЗКА
function showLoading(state){
    loadingSpinner.style.display =
        state ? 'flex' : 'none';
}

//РАНДОМНЫЕ МЕМЫ
function shuffle(arr){
    for(let i = arr.length - 1; i > 0; i--){
        let j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

//СОЗДАНИЕ СЛАЙДА
function createSlide(url){
    const slide = document.createElement('div');
    slide.className = 'slide';
    const img = document.createElement('img');
    img.src = url;
    // lazy loading
    img.loading = 'lazy';
    img.onerror = () => {
        slide.innerHTML = `
            <div class="error-message">
                Мем не загрузился
            </div>
        `;
    };
    slide.appendChild(img);
    return slide;
}

//ОТОБРАЖЕНИЕ
function showMemes(list){
    slidesContainer.innerHTML = '';
    list.forEach(meme => {
        slidesContainer.appendChild(
            createSlide(meme.url)
        );
    });
    slides = document.querySelectorAll('.slide');
    index = 0;
    updatePosition();
}

//API ЗАГРУЗКА
async function fetchRandomMemes(){
    try{
        const response = await fetch(
            'https://meme-api.com/gimme/30'
        );
        const data = await response.json();
        return (data.memes || [])
            .filter(post => {
                return (
                    post.url &&
                    (
                        post.url.endsWith('.jpg') ||
                        post.url.endsWith('.png') ||
                        post.url.endsWith('.jpeg') ||
                        post.url.includes('redd.it')
                    )
                );
            })
            .map(post => ({
                url: post.url
            }));
    }catch(error){
        console.error(error);
        return [];
    }
}

//ОБНОВИТЬ
async function loadMemes(){
    if(isLoading) return;
    isLoading = true;
    showLoading(true);
    try{
        // cache
        if(cache.length >= BUFFER_SIZE){
            memes = shuffle([...cache]);
            showMemes(
                memes.slice(0, BUFFER_SIZE)
            );
            showLoading(false);
            isLoading = false;
            return;
        }

        // загрузка мемов
        cache = await fetchRandomMemes();
        //дубликаты убирает
        cache = cache.filter(
            (meme, index, self) =>
                index === self.findIndex(
                    m => m.url === meme.url
                )
        );

        //перемешивание
        cache = shuffle(cache);
        memes = cache.slice(0, BUFFER_SIZE);
        showMemes(memes);
        preloadImages();
    }catch(error){
        console.error(error);
        slidesContainer.innerHTML = `
            <p class="error-message">
                Ошибка загрузки мемов
            </p>
        `;
    }
    finally{
        showLoading(false);
        isLoading = false;
    }
}

//ОБНОВИТЬ
async function refreshMemes(){
    showLoading(true);
    try{
        cache = await fetchRandomMemes();
        cache = shuffle(cache);
        memes = cache.slice(0, BUFFER_SIZE);
        showMemes(memes);
        preloadImages();
    }catch(error){
        console.error(error);
    }
    finally{
        showLoading(false);
    }
}

//заранее загрузка мемов
function preloadImages(){
    const nextMemes = cache.slice(
        BUFFER_SIZE,
        BUFFER_SIZE + 10
    );
    nextMemes.forEach(meme => {
        const img = new Image();
        img.src = meme.url;
    });
}

//СЛАЙДЕР(КАРУСЕЛЬ)
function updatePosition(){
    if(!slides.length) return;
    requestAnimationFrame(() => {
        const width = slides[0].offsetWidth;
        slidesContainer.style.transform =
            `translateX(${-index * width}px)`;
    });
    startDegradationTimer();
}

//НАЗАД
function prevSlide(){
    if(!slides.length) return;
    index = (index - 1 + slides.length) % slides.length;
    updatePosition();
}

//ВПЕРЁД
function nextSlide(){
    if(!slides.length) return;
    index++;
    if(index >= slides.length){
        index = 0;
    }

    updatePosition();
}

//ПОДЕЛИТЬСЯ
async function shareMeme(){
    if(!slides.length) return;
    const img = slides[index].querySelector('img');
    try{
        await navigator.clipboard.writeText(
            img.src
        );
        alert('Ссылка скопирована');
    }catch{
        alert('Ошибка копирования');
    }
}

//ВЗРЫВ
function explode(img){
    const rect = img.getBoundingClientRect();
    const explosion = boomGif.cloneNode(true);
    explosion.style.position = 'fixed';
    explosion.style.left = rect.left + 'px';
    explosion.style.top = rect.top + 'px';
    explosion.style.width = rect.width + 'px';
    explosion.style.height = rect.height + 'px';
    document.body.appendChild(explosion);
    boomSound.currentTime = 0;
    boomSound.play();
    setTimeout(() => {
        explosion.remove();
    }, 600);
}

//ЖАЛОБА
function complainMeme(){
    if(!slides.length) return;
    const slide = slides[index];
    const img = slide.querySelector('img');
    explode(img);
    slide.remove();
    slides =  document.querySelectorAll('.slide');
    if(!slides.length){
        refreshMemes();
        return;
    }
    index %= slides.length;
    updatePosition();
}

//ДЕГРАДАЦИЯ + СМЕРТЬ
function startDegradationTimer(){
    clearInterval(degradationTimer);
    secondsOnMeme = 0;
    degradationTimer = setInterval(() => {
        secondsOnMeme++;
        // после 12 секунд начинается деградацию
        if(secondsOnMeme > 12){
            degradation++;
            degradationSpan.textContent = degradation;
            if(degradation >= 100){
                youDiedOverlay.style.display =  'flex';
                deathSound.play();
                clearInterval(
                    degradationTimer
                );
                setTimeout(() => {
                    location.reload();

                }, 4000);
            }
        }
    }, 1000);
}

//КНОПКИ
prevBtn.onclick = prevSlide;
nextBtn.onclick = nextSlide;
updateBtn.onclick = refreshMemes;
shareBtn.onclick = shareMeme;
complainBtn.onclick = complainMeme;

//ЗАПУСК
loadMemes();
preloadImages();

