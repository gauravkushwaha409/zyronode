/** Saves a fetched file through a temporary link, without leaving the page. */
export function triggerBlobDownload(blob: Blob, fileName: string) {
	const blobUrl = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = blobUrl;
	link.download = fileName;
	document.body.appendChild(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(blobUrl);
}
