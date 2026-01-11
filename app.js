// app.js
(() => {
    "use strict";
  
    // Fallback ако data.js не е зареден (за да не стои празно)
    const EU_FALLBACK = [
      "Австрия","Белгия","България","Хърватия","Кипър","Чехия","Дания","Естония","Финландия",
      "Франция","Германия","Гърция","Унгария","Ирландия","Италия","Латвия","Литва","Люксембург",
      "Малта","Нидерландия","Полша","Португалия","Румъния","Словакия","Словения","Испания","Швеция"
    ];
  
    // normalize globals
    window.EU_BG = Array.isArray(window.EU_BG) && window.EU_BG.length ? window.EU_BG : EU_FALLBACK;
    window.FLAGS = window.FLAGS || {};
    if (!window.CITIES_BG || !Object.keys(window.CITIES_BG).length) {
        console.error("CITIES_BG is missing or empty. Check data.js load order.");
      }
      
  
    // ---------- helpers ----------
    const $ = (id) => document.getElementById(id);
  
    function escapeHtml(str){
      return String(str)
        .replaceAll("&","&amp;")
        .replaceAll("<","&lt;")
        .replaceAll(">","&gt;")
        .replaceAll('"',"&quot;")
        .replaceAll("'","&#039;");
    }
  
    /**
     * Нормализира ключа на държавата до BG ключ (за да намерим CITIES_BG)
     * Поддържа случаи, когато по грешка се подаде EN име (например "Romania").
     */
    function normalizeCountryKey(countryPicked) {
      if (!countryPicked) return null;
  
      // 1) директно BG ключ?
      if (window.CITIES_BG?.[countryPicked]) return countryPicked;
  
      // 2) trim (скрити интервали)
      const trimmed = String(countryPicked).trim();
      if (window.CITIES_BG?.[trimmed]) return trimmed;
  
      // 3) reverse lookup от EN display name -> BG ключ
      const enMap = window.I18N_EN?.countryNames || {};
      const bgKey = Object.keys(enMap).find(bg => enMap[bg] === trimmed);
      if (bgKey && window.CITIES_BG?.[bgKey]) return bgKey;
  
      // 4) reverse lookup от BG display name (ако някой ден стане нужно)
      const bgMap = window.I18N_BG?.countryNames || {};
      const bgKey2 = Object.keys(bgMap).find(bg => bgMap[bg] === trimmed);
      if (bgKey2 && window.CITIES_BG?.[bgKey2]) return bgKey2;
  
      return null;
    }
  
    function createRoulette({ listEl, itemHeight = 46, renderItem }) {
      let items = [];
      let index = 0;
      let running = false;
      let timer = null;
  
      function render() {
        listEl.innerHTML = items.map((item, i) => {
          const cls = i === index ? "active" : "";
          return `<li class="${cls}">${renderItem ? renderItem(item) : escapeHtml(String(item))}</li>`;
        }).join("");
  
        const offset = 120 - (itemHeight / 2) - (index * itemHeight);
        listEl.style.transform = `translateY(${offset}px)`;
      }
  
      function setItems(newItems) {
        items = Array.isArray(newItems) ? newItems.slice() : [];
        index = 0;
        render();
      }
  
      function start() {
        if (!items.length || running) return;
        running = true;
  
        timer = setInterval(() => {
          index = (index + 1) % items.length;
          render();
        }, 70);
      }
  
      function stop() {
        if (!running) return null;
        running = false;
        clearInterval(timer);
        timer = null;
  
        const extra = Math.floor(Math.random() * Math.min(10, items.length));
        index = (index + extra) % items.length;
        render();
  
        return items[index] ?? null;
      }
  
      function destroy() {
        clearInterval(timer);
        timer = null;
        running = false;
      }
  
      return { setItems, start, stop, destroy, getSelected: () => items[index] ?? null };
    }
  
    // ---------- i18n ----------
    let currentLang = "bg";
  
    function dict(){
      return currentLang === "en" ? window.I18N_EN : window.I18N_BG;
    }
  
    function t(key){
      return dict()[key] ?? key;
    }
  
    function countryDisplayName(bgName){
      const names = dict().countryNames || {};
      return names[bgName] ?? bgName;
    }
  
    // ---------- elements ----------
    const el = {
      appSubtitle: $("appSubtitle"),
      langLabel: $("langLabel"),
      btnLang: $("btnLang"),
      btnStart: $("btnStart"),
      btnReset: $("btnReset"),
      btnStopCountry: $("btnStopCountry"),
      btnStopCity: $("btnStopCity"),
  
      hCountry: $("hCountry"),
      hCity: $("hCity"),
  
      stateCountryLabel: $("stateCountryLabel"),
      stateCityLabel: $("stateCityLabel"),
      stateCountry: $("stateCountry"),
      stateCity: $("stateCity"),
  
      pickedCountryLabel: $("pickedCountryLabel"),
      pickedCityLabel: $("pickedCityLabel"),
      pickedCountry: $("pickedCountry"),
      pickedCity: $("pickedCity"),
      pickedCountryFlag: $("pickedCountryFlag"),
  
      btnStopCountryTxt: $("btnStopCountryTxt"),
      btnStopCityTxt: $("btnStopCityTxt"),
  
      finalCountryLabel: $("finalCountryLabel"),
      finalCityLabel: $("finalCityLabel"),
      finalStatusLabel: $("finalStatusLabel"),
      finalCountry: $("finalCountry"),
      finalCity: $("finalCity"),
      finalStatus: $("finalStatus"),
      finalCountryFlag: $("finalCountryFlag"),
  
      toast: $("toast"),
      noteText: $("noteText"),
  
      countryList: $("countryList"),
      cityList: $("cityList"),
    };
  
    // ---------- renderers ----------
    function renderCountry(countryKeyMaybeBG){
      // countryKeyMaybeBG би трябвало да е BG ключ (EU_BG), но да сме сигурни:
      const bgKey = normalizeCountryKey(countryKeyMaybeBG) || countryKeyMaybeBG;
      const flag = window.FLAGS?.[bgKey] ?? "🏳️";
      const name = countryDisplayName(bgKey);
      return `<span class="flag" aria-hidden="true">${flag}</span><span>${escapeHtml(name)}</span>`;
    }
  
    function renderCity(city){
      return `<span>${escapeHtml(city)}</span>`;
    }
  
    const countryRoulette = createRoulette({ listEl: el.countryList, renderItem: renderCountry });
    const cityRoulette = createRoulette({ listEl: el.cityList, renderItem: renderCity });
  
    // ---------- state ----------
    let selectedCountryBG = null;
    let selectedCity = null;
  
    function showToast(message, ok=true){
      el.toast.textContent = message;
      el.toast.style.borderColor = ok ? "rgba(75,224,138,.25)" : "rgba(255,107,107,.25)";
      el.toast.style.background = ok ? "rgba(75,224,138,.10)" : "rgba(255,107,107,.10)";
      el.toast.classList.add("show");
    }
  
    function clearToast(){
      el.toast.classList.remove("show");
      el.toast.textContent = "";
    }
  
    function setFinal(){
      el.finalCountry.textContent = selectedCountryBG ? countryDisplayName(selectedCountryBG) : "—";
      el.finalCountryFlag.textContent = selectedCountryBG ? (window.FLAGS?.[selectedCountryBG] ?? "") : "";
      el.finalCity.textContent = selectedCity ?? "—";
  
      if (selectedCountryBG && selectedCity) el.finalStatus.textContent = t("status_done");
      else if (selectedCountryBG) el.finalStatus.textContent = t("status_pick_city");
      else el.finalStatus.textContent = t("status_pick_country");
    }
  
    function applyTexts(){
      document.documentElement.lang = currentLang;
      el.langLabel.textContent = currentLang.toUpperCase();
  
      $("appTitle").textContent = t("app_title");
      el.appSubtitle.textContent = t("app_subtitle");
  
      el.btnLang.innerHTML = `🌐 ${escapeHtml(t("btn_lang"))}`;
      el.btnStart.innerHTML = `▶ ${escapeHtml(t("btn_start"))}`;
      el.btnReset.innerHTML = `↻ ${escapeHtml(t("btn_reset"))}`;
  
      el.hCountry.textContent = t("h_country");
      el.hCity.textContent = t("h_city");
  
      el.stateCountryLabel.textContent = t("state_label");
      el.stateCityLabel.textContent = t("state_label");
  
      el.pickedCountryLabel.textContent = t("picked_label");
      el.pickedCityLabel.textContent = t("picked_label");
  
      el.btnStopCountryTxt.textContent = t("btn_stop_country");
      el.btnStopCityTxt.textContent = t("btn_stop_city");
  
      el.finalCountryLabel.textContent = t("final_country");
      el.finalCityLabel.textContent = t("final_city");
      el.finalStatusLabel.textContent = t("final_status");
  
      el.noteText.textContent = t("note");
  
      // re-render lists in new language (country names)
      countryRoulette.setItems(window.EU_BG);
  
      if (selectedCountryBG) {
        const cities = window.CITIES_BG?.[selectedCountryBG] ?? [];
        cityRoulette.setItems(cities.length ? cities : ["—"]);
      } else {
        cityRoulette.setItems(["—"]);
      }
  
      // update picked labels
      el.pickedCountry.textContent = selectedCountryBG ? countryDisplayName(selectedCountryBG) : "—";
      el.pickedCountryFlag.textContent = selectedCountryBG ? (window.FLAGS?.[selectedCountryBG] ?? "") : "";
      el.pickedCity.textContent = selectedCity ?? "—";
  
      setFinal();
    }
  
    function resetAll(){
      clearToast();
      selectedCountryBG = null;
      selectedCity = null;
  
      el.pickedCountry.textContent = "—";
      el.pickedCity.textContent = "—";
      el.pickedCountryFlag.textContent = "";
  
      el.stateCountry.textContent = t("state_ready");
      el.stateCity.textContent = t("state_wait_country");
  
      el.btnStopCountry.disabled = true;
      el.btnStopCity.disabled = true;
  
      countryRoulette.destroy();
      cityRoulette.destroy();
  
      countryRoulette.setItems(window.EU_BG);
      cityRoulette.setItems(["—"]);
  
      setFinal();
    }
  
    // ---------- events ----------
    el.btnLang.addEventListener("click", () => {
      currentLang = currentLang === "bg" ? "en" : "bg";
      applyTexts();
    });
  
    el.btnStart.addEventListener("click", () => {
      clearToast();
  
      selectedCountryBG = null;
      selectedCity = null;
  
      el.pickedCountry.textContent = "—";
      el.pickedCity.textContent = "—";
      el.pickedCountryFlag.textContent = "";
  
      el.stateCountry.textContent = t("state_spinning");
      el.stateCity.textContent = t("state_wait_country");
  
      el.btnStopCountry.disabled = false;
      el.btnStopCity.disabled = true;
  
      countryRoulette.start();
      setFinal();
    });
  
    el.btnStopCountry.addEventListener("click", () => {
      const picked = countryRoulette.stop();
      if (!picked) return;
  
      // normalize to BG key for cities lookup
      const countryBG = normalizeCountryKey(picked);
  
      if (!countryBG) {
        el.stateCity.textContent = "—";
        el.btnStopCity.disabled = true;
        showToast(t("toast_missing"), false);
        setFinal();
        return;
      }
  
      selectedCountryBG = countryBG;
      el.pickedCountry.textContent = countryDisplayName(countryBG);
      el.pickedCountryFlag.textContent = window.FLAGS?.[countryBG] ?? "";
      el.stateCountry.textContent = t("state_selected");
  
      const cities = window.CITIES_BG?.[countryBG] ?? [];
      if (!cities.length){
        el.stateCity.textContent = "—";
        el.btnStopCity.disabled = true;
        showToast(t("toast_missing"), false);
        setFinal();
        return;
      }
  
      selectedCity = null;
      el.pickedCity.textContent = "—";
  
      cityRoulette.destroy();
      cityRoulette.setItems(cities);
      cityRoulette.start();
  
      el.stateCity.textContent = t("state_spinning");
      el.btnStopCity.disabled = false;
      el.btnStopCountry.disabled = true;
  
      setFinal();
    });
  
    el.btnStopCity.addEventListener("click", () => {
      const city = cityRoulette.stop();
      if (!city) return;
  
      selectedCity = city;
      el.pickedCity.textContent = city;
  
      el.stateCity.textContent = t("city_selected");
      el.btnStopCity.disabled = true;
  
      const countryName = selectedCountryBG ? countryDisplayName(selectedCountryBG) : "";
      showToast(dict().toast_win(selectedCity, countryName), true);
  
      setFinal();
    });
  
    el.btnReset.addEventListener("click", resetAll);
  
    // ---------- init ----------
    countryRoulette.setItems(window.EU_BG);
    cityRoulette.setItems(["—"]);
    applyTexts();
    resetAll();
  })();
  