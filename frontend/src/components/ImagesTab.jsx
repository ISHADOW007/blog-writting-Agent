import { getImagesZipUrl, resolveAssetUrl } from "../api";

// Images tab shows both the planned image specs and the actual rendered assets.
function ImagesTab({ result, imageFiles }) {
  if (result?.image_status === "disabled") {
    return <p className="empty-state">Image generation was turned off for this run.</p>;
  }

  if (!result?.image_specs?.length && imageFiles.length === 0) {
    return <p className="empty-state">No images generated for this blog.</p>;
  }

  return (
    <div className="stack">
      {result?.image_specs?.length ? (
        <div className="image-plan">
          <h3>Image Plan</h3>
          <pre>{JSON.stringify(result.image_specs, null, 2)}</pre>
        </div>
      ) : null}

      {imageFiles.length ? (
        <div className="image-grid">
          {imageFiles.map((src) => (
            <figure key={src} className="image-card">
              <img src={resolveAssetUrl(src)} alt={src} loading="lazy" />
              <figcaption>{src.split("/").pop()}</figcaption>
            </figure>
          ))}
        </div>
      ) : null}

      <a className="secondary-button link-button fit" href={getImagesZipUrl()}>
        Download Images Zip
      </a>
    </div>
  );
}

export default ImagesTab;
