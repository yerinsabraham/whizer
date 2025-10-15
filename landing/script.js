const TALLY_WAITLIST_URL = "https://tally.so/r/whizer-waitlist";

const form = document.getElementById("waitlist-form");
const emailInput = document.getElementById("email");
const feedback = document.getElementById("form-feedback");

if (form && emailInput && feedback) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    feedback.textContent = "";

    if (!emailInput.value.trim()) {
      feedback.textContent = "Please add your email to continue.";
      emailInput.focus();
      return;
    }

    if (!emailInput.checkValidity()) {
      feedback.textContent = "That email doesn’t look quite right yet.";
      emailInput.focus();
      return;
    }

    const url = `${TALLY_WAITLIST_URL}?email=${encodeURIComponent(emailInput.value.trim())}`;
    window.open(url, "_blank", "noopener");
    feedback.textContent = "Opening the waitlist in a new tab…";
    form.reset();
  });

  emailInput.addEventListener("input", () => {
    if (feedback.textContent) {
      feedback.textContent = "";
    }
  });
}
