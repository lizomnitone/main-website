// Specialty pages: photo carousel, lightbox, tool lists from tools.json, and section menu.

// Carousel: native scroll-snap track, with previous/next buttons added when there is overflow.
for (const carousel of document.querySelectorAll("[data-carousel]")) {
	const track = carousel.querySelector("[data-carousel-track]");
	const prev = carousel.querySelector("[data-carousel-prev]");
	const next = carousel.querySelector("[data-carousel-next]");
	const step = () => {
		const slide = track.querySelector("li");
		return slide ? slide.getBoundingClientRect().width : track.clientWidth;
	};
	const update = () => {
		const scrollable = track.scrollWidth > track.clientWidth + 1;
		prev.hidden = !scrollable;
		next.hidden = !scrollable;
		prev.disabled = track.scrollLeft <= 1;
		next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
	};
	prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
	next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
	track.addEventListener("scroll", update, { passive: true });
	window.addEventListener("resize", update);
	update();
}

// Lightbox: links point at the full-size photo, so they still work without JavaScript.
const lightboxLinks = [...document.querySelectorAll("[data-lightbox]")];
if (lightboxLinks.length) {
	const dialog = document.createElement("dialog");
	dialog.className = "lightbox";
	dialog.setAttribute("aria-label", "Photo viewer");
	dialog.innerHTML = `
		<figure>
			<img alt="" />
			<figcaption></figcaption>
		</figure>
		<button class="lightbox-close" type="button" aria-label="Close photo viewer">×</button>
		<button class="lightbox-prev" type="button" aria-label="Previous photo">‹</button>
		<button class="lightbox-next" type="button" aria-label="Next photo">›</button>
	`;
	document.body.append(dialog);
	const image = dialog.querySelector("img");
	const caption = dialog.querySelector("figcaption");
	let current = 0;
	const show = (index) => {
		current = (index + lightboxLinks.length) % lightboxLinks.length;
		const link = lightboxLinks[current];
		const alt = link.querySelector("img")?.alt ?? "";
		image.src = link.href;
		image.alt = alt;
		caption.textContent = `${alt} (${current + 1} of ${lightboxLinks.length})`;
		if (!dialog.open) dialog.showModal();
	};
	lightboxLinks.forEach((link, index) => {
		link.addEventListener("click", (event) => {
			event.preventDefault();
			show(index);
		});
	});
	const single = lightboxLinks.length < 2;
	dialog.querySelector(".lightbox-prev").hidden = single;
	dialog.querySelector(".lightbox-next").hidden = single;
	dialog.querySelector(".lightbox-close").addEventListener("click", () => dialog.close());
	dialog.querySelector(".lightbox-prev").addEventListener("click", () => show(current - 1));
	dialog.querySelector(".lightbox-next").addEventListener("click", () => show(current + 1));
	dialog.addEventListener("click", (event) => {
		if (event.target === dialog) dialog.close();
	});
	dialog.addEventListener("keydown", (event) => {
		if (event.key === "ArrowLeft") show(current - 1);
		if (event.key === "ArrowRight") show(current + 1);
	});
	dialog.addEventListener("close", () => lightboxLinks[current].focus());
}

// Tool lists: render the hand-picked highlight tools for this specialty from the shared catalog.
const toolLists = document.querySelectorAll("[data-tool-ids]");
if (toolLists.length) {
	fetch("/tools.json")
		.then((response) => {
			if (!response.ok) throw new Error("Could not load the tools catalog.");
			return response.json();
		})
		.then((tools) => {
			const byId = new Map(tools.map((tool) => [tool.ID, tool]));
			for (const list of toolLists) {
				// Show the hand-picked tools in the order listed in data-tool-ids.
				const matches = list.dataset.toolIds
					.split("|")
					.map((id) => byId.get(id))
					.filter(Boolean);
				list.replaceChildren(
					...matches.map((tool) => {
						const item = document.createElement("li");
						const card = document.createElement("a");
						card.className = "tool-card external";
						card.href = tool.link;
						card.target = "_blank";
						card.rel = "noopener noreferrer";
						const image = document.createElement("img");
						image.src = tool["photo file"];
						image.alt = "";
						image.loading = "lazy";
						const name = document.createElement("span");
						name.className = "tool-name";
						name.textContent = tool.name;
						const more = document.createElement("span");
						more.className = "tool-more";
						more.textContent = "More info";
						card.append(image, name, more);
						item.append(card);
						return item;
					}),
				);
			}
		})
		.catch(() => {
			for (const list of toolLists) {
				list.innerHTML = '<li>Could not load the tool list. Browse the <a href="https://wiki.protospace.ca/Tools_we_have">tools on the wiki</a> instead.</li>';
			}
		});
}

// Section menu: highlight the section currently in view.
const sectionLinks = [...document.querySelectorAll(".section-nav a")];
if (sectionLinks.length && "IntersectionObserver" in window) {
	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				for (const link of sectionLinks) {
					if (link.hash === `#${entry.target.id}`) link.setAttribute("aria-current", "true");
					else link.removeAttribute("aria-current");
				}
			}
		},
		{ rootMargin: "-30% 0px -60% 0px" },
	);
	for (const link of sectionLinks) {
		const section = document.querySelector(link.hash);
		if (section) observer.observe(section);
	}
}
