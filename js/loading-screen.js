(() => {
  const minimumInitialTime = 2000;
  const minimumRequestTime = 220;
  const screen = document.querySelector("#loadingScreen");
  let activeRequests = 0;
  let initialTimeElapsed = false;
  let hideTimer = null;
  let requestStartedAt = 0;

  function hideWhenReady() {
    if (!initialTimeElapsed || activeRequests > 0) return;
    const elapsed = Date.now() - requestStartedAt;
    const wait = requestStartedAt ? Math.max(0, minimumRequestTime - elapsed) : 0;
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => {
      if (activeRequests > 0) return;
      document.body.classList.add("is-ready");
      screen.classList.add("is-hidden");
    }, wait);
  }

  window.scheduleLoading = {
    begin() {
      activeRequests += 1;
      if (activeRequests === 1) {
        requestStartedAt = Date.now();
        window.clearTimeout(hideTimer);
        screen.classList.remove("is-hidden");
      }
    },
    end() {
      activeRequests = Math.max(0, activeRequests - 1);
      hideWhenReady();
    },
  };

  window.setTimeout(() => {
    initialTimeElapsed = true;
    hideWhenReady();
  }, minimumInitialTime);
})();
