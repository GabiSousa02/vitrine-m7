import Icon from "./Icon.jsx";
import { categoryLabel, formatNumber, formatPrice } from "../utils/products.js";

export function imageFallback(event) {
  if (!event.currentTarget.src.endsWith("/placeholder.svg"))
    event.currentTarget.src = "/placeholder.svg";
}

export default function ProductCard({
  product,
  favorite,
  onFavorite,
  onDetails,
}) {
  return (
    <article className="product-card">
      <div className={`product-visual tone-${product.id % 4}`}>
        <button
          className={`favorite-button ${favorite ? "is-favorite" : ""}`}
          onClick={() => onFavorite(product)}
          aria-pressed={favorite}
          aria-label={`${favorite ? "Remover" : "Guardar"} ${product.title} ${favorite ? "dos" : "nos"} favoritos`}
        >
          <Icon name="heart" size={19} />
        </button>
        <button
          className="product-image-button"
          onClick={() => onDetails(product)}
          aria-label={`Ver detalhes de ${product.title}`}
        >
          <img
            src={product.thumbnail}
            alt={product.title}
            loading="lazy"
            onError={imageFallback}
          />
        </button>
        {product.stock === 0 && <span className="sold-out">Sem stock</span>}
      </div>
      <div className="product-information">
        <div className="product-meta">
          <span>{categoryLabel(product.category)}</span>
          <span className="rating">
            <Icon name="star" size={13} />
            {formatNumber(product.rating)}
          </span>
        </div>
        <h3>
          <button onClick={() => onDetails(product)}>{product.title}</button>
        </h3>
        <p className="product-brand">{product.brand}</p>
        <div className="product-bottom">
          <strong>{formatPrice(product.price)}</strong>
          <button
            className="detail-link"
            onClick={() => onDetails(product)}
            aria-label={`Abrir ${product.title}`}
          >
            <Icon name="arrow" size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}
