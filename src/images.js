// 載圖。手機網路不穩、記憶體不夠時會載不到：隔一下再試，最多三次；還是不行就是 null，畫面會改用暫時的畫法
export const loadImage = (src, tries = 3) => new Promise((done) => {
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = () => (tries > 1 ? setTimeout(() => loadImage(src, tries - 1).then(done), 500) : done(null));
  img.src = src;
});
