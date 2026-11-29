const book = document.querySelector("#book");
const turn = document.querySelector("#spread-turn");
const front = document.querySelector("#spread-front");
const back = document.querySelector("#spread-back");
const previousButton = document.querySelector("#previous-page");
const nextButton = document.querySelector("#next-page");
const pageNumber = document.querySelector("#page-number");
const mobileLayout = window.matchMedia("(max-width: 700px)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const desktopPages = [0, 1, 3, 5];
const lastPage = 5;

let currentPage = 0;
let isTurning = false;
let touchStart = null;
let suppressClickUntil = 0;

function pagesFor(index) {
  if (mobileLayout.matches) return [null, index];
  if (index === 0) return [null, 0];
  if (index === lastPage) return [lastPage, null];
  return [index, index + 1];
}

function fillFace(face, index) {
  const [leftPage, rightPage] = pagesFor(index);

  for (const [side, pageIndex] of [["left", leftPage], ["right", rightPage]]) {
    const slot = face.querySelector(`#${face.id.includes("back") ? "back" : "front"}-${side}`);
    slot.classList.toggle("page--blank", pageIndex === null);
    slot.setAttribute("aria-label", pageIndex === null ? "Blank page" : `Page ${pageIndex + 1} of 6`);
    slot.replaceChildren();

    if (pageIndex !== null) {
      const template = document.querySelector(`#page-${pageIndex + 1}`);
      slot.append(template.content.cloneNode(true));
    }
  }
}

function clearFace(face) {
  for (const slot of face.querySelectorAll(".page")) {
    slot.classList.add("page--blank");
    slot.setAttribute("aria-label", "Blank page");
    slot.replaceChildren();
  }
}

function normalizePageForLayout() {
  if (!mobileLayout.matches && currentPage > 0 && currentPage < lastPage) {
    currentPage = currentPage <= 2 ? 1 : 3;
  }
}

function updateControls() {
  const position = desktopPages.indexOf(currentPage);
  previousButton.disabled = mobileLayout.matches ? currentPage === 0 : position === 0;
  nextButton.disabled = mobileLayout.matches ? currentPage === lastPage : position === desktopPages.length - 1;

  if (mobileLayout.matches || currentPage === 0 || currentPage === lastPage) {
    pageNumber.textContent = `${String(currentPage + 1).padStart(2, "0")} / 06`;
  } else {
    pageNumber.textContent = `${String(currentPage + 1).padStart(2, "0")}–${String(currentPage + 2).padStart(2, "0")} / 06`;
  }
}

function nextPageIndex(direction) {
  if (mobileLayout.matches) {
    const next = currentPage + direction;
    return next < 0 || next > lastPage ? null : next;
  }

  const position = desktopPages.indexOf(currentPage);
  const next = desktopPages[position + direction];
  return next === undefined ? null : next;
}

function finishTurn(targetPage) {
  currentPage = targetPage;
  normalizePageForLayout();
  turn.style.transform = "";
  fillFace(front, currentPage);
  clearFace(back);
  isTurning = false;
  updateControls();
}

function turnPage(direction) {
  if (isTurning) return;

  const targetPage = nextPageIndex(direction);
  if (targetPage === null) return;

  isTurning = true;
  fillFace(back, targetPage);
  turn.style.transform = direction > 0 ? "rotateY(-180deg)" : "rotateY(180deg)";

  if (reducedMotion.matches) {
    finishTurn(targetPage);
    return;
  }

  window.setTimeout(() => finishTurn(targetPage), 820);
}

previousButton.addEventListener("click", () => turnPage(-1));
nextButton.addEventListener("click", () => turnPage(1));

book.addEventListener("click", (event) => {
  if (event.target.closest("a, button") || Date.now() < suppressClickUntil) return;

  const bounds = book.getBoundingClientRect();
  turnPage(event.clientX < bounds.left + bounds.width / 2 ? -1 : 1);
});

book.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "touch") touchStart = { x: event.clientX, y: event.clientY };
});

book.addEventListener("pointerup", (event) => {
  if (!touchStart || event.pointerType !== "touch") return;

  const deltaX = event.clientX - touchStart.x;
  const deltaY = event.clientY - touchStart.y;
  touchStart = null;

  if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
    suppressClickUntil = Date.now() + 500;
    turnPage(deltaX < 0 ? 1 : -1);
  }
});

book.addEventListener("pointercancel", () => {
  touchStart = null;
});

window.addEventListener("keydown", (event) => {
  if (event.target.closest("input, textarea, select, a, [contenteditable='true']")) return;
  if (event.key === "ArrowRight") {
    event.preventDefault();
    turnPage(1);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    turnPage(-1);
  }
});

mobileLayout.addEventListener("change", () => {
  if (isTurning) return;

  normalizePageForLayout();
  fillFace(front, currentPage);
  updateControls();
});

fillFace(front, currentPage);
clearFace(back);
updateControls();
