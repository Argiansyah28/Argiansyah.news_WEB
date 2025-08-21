const searchInput = document.getElementById("searchInput");
const dateInput = document.getElementById("dateInput");
const dateDisplayText = document.getElementById("dateDisplayText");
const featuredArticleContainer = document.getElementById("featuredArticle");
const newsGrid = document.getElementById("newsGrid");

// Ganti API Key sesuai milik Anda
const GNEWS_KEY = "fcd446c20f234c0526ea6e6f32d8f9ea";
const GUARDIAN_KEY = "963cd663-60ae-4958-b690-8c689954fce3";
const NEWSDATA_KEY = "pub_d925245149c94d6d9e60575ad674c7e7"; // API Key Anda yang baru

// Menyiapkan rentang tanggal: dari 30 hari yang lalu sampai hari ini
const today = new Date();
const thirtyDaysAgo = new Date();
thirtyDaysAgo.setDate(today.getDate() - 30);
const fromDateISO = thirtyDaysAgo.toISOString().split('T')[0];

// Menambahkan event listener untuk memicu kalender
const dateLabel = document.querySelector(".custom-date-picker");
dateLabel.addEventListener("click", () => {
  try {
    dateInput.showPicker();
  } catch (error) {
    console.error("Browser tidak mendukung showPicker():", error);
    dateInput.click();
  }
});

let allNews = [];
let debounceTimeout;

const placeholderImage = 'https://via.placeholder.com/600x400.png?text=AI+News';

async function fetchGNews() {
    const res = await fetch(`https://gnews.io/api/v4/search?q=artificial%20intelligence&lang=en&from=${fromDateISO}&token=${GNEWS_KEY}`);
    const data = await res.json();
    return data.articles.map(a => ({
        title: a.title,
        url: a.url,
        date: a.publishedAt,
        source: a.source.name || "GNews",
        description: a.description,
        imageUrl: a.image
    })).filter(a => a.title && a.imageUrl);
}

async function fetchGuardian() {
    const res = await fetch(`https://content.guardianapis.com/search?q=artificial%20intelligence&from-date=${fromDateISO}&show-fields=thumbnail,trailText&api-key=${GUARDIAN_KEY}`);
    const data = await res.json();
    return data.response.results.map(a => ({
        title: a.webTitle,
        url: a.webUrl,
        date: a.webPublicationDate,
        source: "The Guardian",
        description: a.fields ? a.fields.trailText : a.webTitle,
        imageUrl: a.fields ? a.fields.thumbnail : null
    })).filter(a => a.title && a.imageUrl);
}

async function fetchNewsData() {
    const res = await fetch(`https://newsdata.io/api/1/news?apikey=${NEWSDATA_KEY}&q=artificial%20intelligence&language=en`);
    const data = await res.json();
    if (!data.results) {
        console.error("NewsData.io: Tidak ada hasil atau terjadi kesalahan", data);
        return [];
    }
    return data.results.map(a => ({
        title: a.title,
        url: a.link,
        date: a.pubDate,
        source: a.source_id || "NewsData.io",
        description: a.description,
        imageUrl: a.image_url
    })).filter(a => a.title && a.imageUrl);
}

function applyFilters() {
    const keyword = searchInput.value.toLowerCase();
    const selectedDate = dateInput.value;

    const filteredNews = allNews.filter(article => {
        const keywordMatch = !keyword || article.title.toLowerCase().includes(keyword);
        const articleDate = new Date(article.date).toISOString().split('T')[0];
        const dateMatch = !selectedDate || articleDate === selectedDate;
        return keywordMatch && dateMatch;
    });

    renderNews(filteredNews);
}

function updateDateDisplay() {
    if (dateInput.value) {
        const selectedDate = new Date(dateInput.value);
        dateDisplayText.textContent = selectedDate.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    } else {
        dateDisplayText.textContent = "Pilih Tanggal";
    }
}

async function loadNews() {
    try {
        const results = await Promise.allSettled([
            fetchGNews(),
            fetchGuardian(),
            fetchNewsData() // Memanggil fungsi baru
        ]);

        allNews = results
            .filter(result => result.status === 'fulfilled')
            .flatMap(result => result.value);

        allNews.sort((a, b) => new Date(b.date) - new Date(a.date));

        renderNews(allNews);

        searchInput.addEventListener("input", () => {
            clearTimeout(debounceTimeout);
            debounceTimeout = setTimeout(applyFilters, 300);
        });

        dateInput.addEventListener("change", () => {
            applyFilters();
            updateDateDisplay();
        });

    } catch (err) {
        console.error("Gagal fetch berita:", err);
        newsGrid.innerHTML = "<p>Gagal mengambil berita. Coba lagi nanti.</p>";
    }
}

function renderNews(newsList) {
    featuredArticleContainer.innerHTML = "";
    newsGrid.innerHTML = "";

    if (newsList.length === 0) {
        newsGrid.innerHTML = "<p>Tidak ada berita yang cocok dengan kriteria pencarian.</p>";
        return;
    }

    const featured = newsList[0];
    if (featured) {
        featuredArticleContainer.innerHTML = `
            <a href="${featured.url}" target="_blank">
                <div class="featured-content" style="background-image: url('${featured.imageUrl || placeholderImage}')">
                    <span class="source">${featured.source}</span>
                    <h3>${featured.title}</h3>
                    <p>${new Date(featured.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </div>
            </a>
        `;
    }

    const gridArticles = newsList.slice(1);
    gridArticles.forEach(n => {
        const articleDiv = document.createElement("div");
        articleDiv.className = "article";
        articleDiv.innerHTML = `
            <a href="${n.url}" target="_blank">
                <img src="${n.imageUrl || placeholderImage}" alt="${n.title}" class="article-image">
                <div class="article-content">
                    <span class="source">${n.source}</span>
                    <h3>${n.title}</h3>
                    <p class="article-date">${new Date(n.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}</p>
                </div>
            </a>
        `;
        newsGrid.appendChild(articleDiv);
    });
}

loadNews();