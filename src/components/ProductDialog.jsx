import { useEffect, useRef } from "react";
import Icon from "./Icon.jsx";
import { imageFallback } from "./ProductCard.jsx";
import {
  categoryLabel,
  formatDate,
  formatNumber,
  formatPrice,
} from "../utils/products.js";

export default function ProductDialog({
  product,
  favorite,
  onFavorite,
  onClose,
}) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previousFocus = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      previousFocus?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="product-dialog"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      aria-labelledby="detail-title"
    >
      <button
        className="dialog-close icon-button"
        onClick={onClose}
        aria-label="Fechar detalhes"
      >
        <Icon name="close" />
      </button>
      <div className="dialog-visual">
        <img
          src={product.thumbnail}
          alt={product.title}
          onError={imageFallback}
        />
      </div>
      <div className="dialog-body">
        <span className="eyebrow">{categoryLabel(product.category)}</span>
        <h2 id="detail-title">{product.title}</h2>
        <p className="muted">{product.brand}</p>
        <strong className="dialog-price">{formatPrice(product.price)}</strong>
        <p className="description">{product.description}</p>
        <dl className="product-facts">
          <div>
            <dt>Avaliação</dt>
            <dd>
              <Icon name="star" size={15} /> {formatNumber(product.rating)} / 5
            </dd>
          </div>
          <div>
            <dt>Disponibilidade</dt>
            <dd>
              {product.stock === null
                ? "—"
                : product.stock > 0
                  ? "✔ Em stock"
                  : "✖ Sem stock"}
            </dd>
          </div>
          <div>
            <dt>Unidades</dt>
            <dd>{formatNumber(product.stock)}</dd>
          </div>
          <div>
            <dt>Atualizado em</dt>
            <dd>{formatDate(product.updatedAt)}</dd>
          </div>
        </dl>
        <button
          className="primary-button full-width"
          aria-pressed={favorite}
          onClick={() => onFavorite(product)}
        >
          <Icon name="heart" size={18} />
          {favorite ? "Remover dos favoritos" : "Guardar nos favoritos"}
        </button>
        <p className="fine-print">
          Preços em dólares americanos (USD). Dados de demonstração.
        </p>
      </div>
    </dialog>
  );
}
