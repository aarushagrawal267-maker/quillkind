const drawings={
 external:'<path d="M14 3h7v7m0-7L11 13m-1-9H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-5"/>',
 workspace:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
 history:'<path d="M3 11a9 9 0 1 1 2.5 7M3 4v6h6m3-4v6l4 2"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 0 1 5 .5c0 2-2.5 2.4-2.5 4M12 16.5h.01"/>',
 leaf:'<path d="M20 3c0 8.5-1.9 15-9 15a6 6 0 0 1-6-6C5 5.5 12 6.5 20 3ZM3 21c4-5 6-8 12-11"/>',
 chat:'<path d="M20 11.5c0 5-4.4 8.5-9 8.5-1.4 0-2.7-.2-3.8-.7L3 21l1.5-4.3A8 8 0 0 1 3 12c0-5.1 3.8-8.5 8.5-8.5S20 6.5 20 11.5Z"/>',
 briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-13 6c5 2 13 2 18 0m-9 0v3"/>',
 globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 align:'<path d="M4 5h16M4 10h11M4 15h16M4 20h9"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3m-10 0 1 14h12l1-14M10 10v6m4-6v6"/>',
 clipboard:'<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1" fill="white"/>',
 sparkles:'<path d="m10 3 1.8 5.4L17 10l-5.2 1.7L10 17l-1.6-5.3L3 10l5.4-1.6L10 3Zm9 11 .9 2.6 2.6.8-2.6.9L19 21l-.9-2.7-2.6-.9 2.6-.8L19 14ZM19 2v4m-2-2h4"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
 feather:'<path d="M20.5 3.5c-3-3-7 .1-9 2l-5 5c-2.3 2.3-2.3 5-1.6 8l6.1-1.7 6.4-6.4H13l6.2-1.8c1.7-2 2.6-3.8 1.3-5.1ZM3 21 15 9"/>',
 sliders:'<path d="M3 6h8m5 0h5M3 12h2m5 0h11M3 18h12m5 0h1"/><circle cx="13" cy="6" r="2"/><circle cx="7.5" cy="12" r="2"/><circle cx="17.5" cy="18" r="2"/>',
 chevron:'<path d="m7 10 5 5 5-5"/>',layers:'<path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5m-18 5 9 5 9-5"/>',
 education:'<path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v5c4 3 8 3 12 0v-5m4-2v7"/>',
 mail:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
 pen:'<path d="m5 14 11-11c.8-.8 1.6-.8 2.4 0l2.6 2.6c.8.8.8 1.6 0 2.4L9.8 19.2 3 21l2-7Zm9-9 5 5m-14 4 5 5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m4 12 5 5L20 6"/>'
};
export function populateIcons(root=document){
 for(const node of root.querySelectorAll('[data-icon]')){
    const name=node.dataset.icon;
    if(!drawings[name])continue;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','icon '+node.className);
    svg.innerHTML=drawings[name];node.replaceWith(svg);
 }
}
