const RATE_LIMIT_KEY = "loops-form-timestamp";
const RATE_LIMIT_WINDOW_MS = 60_000;

const loopsContainer = document.querySelector("[data-loops-form]");

if (loopsContainer) {
  const form = loopsContainer.querySelector("form");
  const formAction = form?.getAttribute("action");
  if (!form || !formAction) {
    return;
  }
  const emailInput = loopsContainer.querySelector("input[type='email']");
  const submitButton = loopsContainer.querySelector("[data-loops-submit]");
  const loadingButton = loopsContainer.querySelector("[data-loops-loading]");
  const feedbackLine = loopsContainer.querySelector("[data-loops-feedback]");
  const successMessage = loopsContainer.querySelector("[data-loops-success]");
  const errorMessage = loopsContainer.querySelector("[data-loops-error]");
  const resetButton = loopsContainer.querySelector("[data-loops-reset]");
  const defaultFormDisplay = window.getComputedStyle(form).display || "block";

  const setVisibility = (element, visible, text) => {
    if (!element) return;
    if (typeof text === "string") {
      element.textContent = text;
    }
    if (visible) {
      element.setAttribute("data-visible", "true");
    } else {
      element.removeAttribute("data-visible");
    }
  };

  const toggleLoading = (isLoading) => {
    if (!submitButton || !loadingButton) return;
    submitButton.style.display = isLoading ? "none" : "";
    loadingButton.style.display = isLoading ? "inline-flex" : "none";
  };

  const resetFeedback = () => {
    setVisibility(feedbackLine, false);
    setVisibility(successMessage, false);
    setVisibility(errorMessage, false);
  };

  const showFinalState = (type, message) => {
    if (type === "success") {
      setVisibility(successMessage, true, message);
    } else {
      setVisibility(errorMessage, true, message);
    }
    form.style.display = "none";
    setVisibility(resetButton, true);
  };

  const resetView = () => {
    form.style.display = defaultFormDisplay;
    form.reset();
    toggleLoading(false);
    setVisibility(resetButton, false);
    resetFeedback();
    emailInput?.focus();
  };

  resetButton?.addEventListener("click", () => {
    resetView();
  });

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!emailInput) return;

    resetFeedback();
    setVisibility(resetButton, false);

    const email = emailInput.value.trim();
    if (!email) {
      setVisibility(feedbackLine, true, "Please add your email to continue.");
      emailInput.focus();
      return;
    }

    if (!emailInput.checkValidity()) {
      setVisibility(feedbackLine, true, "That email doesn't look quite right yet.");
      emailInput.focus();
      return;
    }

    const now = Date.now();
    const lastAttempt = Number(localStorage.getItem(RATE_LIMIT_KEY) || 0);
    if (lastAttempt && lastAttempt + RATE_LIMIT_WINDOW_MS > now) {
      showFinalState("error", "Too many signups, please try again in a little while.");
      return;
    }

    localStorage.setItem(RATE_LIMIT_KEY, `${now}`);
    toggleLoading(true);

    const formBody = new URLSearchParams({
      userGroup: "",
      mailingLists: "",
      email,
      "newsletter-form-input": email,
    }).toString();

    try {
      const response = await fetch(formAction, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody,
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        const errorText = payload?.message || response.statusText || "Unable to join right now.";
        throw new Error(errorText);
      }

      showFinalState("success", "Thanks! We'll be in touch!");
    } catch (error) {
      if (error.message === "Failed to fetch") {
        showFinalState("error", "Too many signups, please try again in a little while.");
        return;
      }
      localStorage.removeItem(RATE_LIMIT_KEY);
      showFinalState("error", error.message || "Oops! Something went wrong, please try again.");
    } finally {
      toggleLoading(false);
    }
  });
}
