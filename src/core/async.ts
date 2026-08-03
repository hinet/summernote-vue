// @ts-nocheck
/**
 * read contents of file as data URL
 */
export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => resolve(event.target.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * create HTMLImageElement from url
 */
export function createImage(url) {
  return new Promise((resolve, reject) => {
    const img = document.createElement('img');
    img.style.display = 'none';
    const onLoad = () => {
      img.removeEventListener('error', onError);
      resolve(img);
    };
    const onError = () => {
      img.removeEventListener('load', onLoad);
      img.remove();
      reject(img);
    };
    img.addEventListener('load', onLoad, { once: true });
    img.addEventListener('error', onError, { once: true });
    document.body.appendChild(img);
    img.src = url;
  });
}
