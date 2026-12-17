// Project "images" can also be short videos (.mp4). Their poster frame is a
// .jpg with the same name next to the video.
export function isVideo(url: string) {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url);
}

export function videoPoster(url: string) {
  return url.replace(/\.(mp4|webm|mov)(\?|$)/i, ".jpg$2");
}
