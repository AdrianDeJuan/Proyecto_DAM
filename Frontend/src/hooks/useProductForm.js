import { useEffect, useState } from 'react';

const emptyForm = {
  name: '',
  description: '',
  price: '',
  category: '',
  status: 'available',
  seller: '',
  images: ''
};

export function useProductForm(initialValues = emptyForm) {
  const [form, setForm] = useState({
    ...emptyForm,
    ...initialValues,
    images: Array.isArray(initialValues.images)
      ? initialValues.images.join('\n')
      : initialValues.images || ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm({
      ...emptyForm,
      ...initialValues,
      images: Array.isArray(initialValues.images)
        ? initialValues.images.join('\n')
        : initialValues.images || ''
    });
  }, [initialValues]);

  function change(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  }

  function validate() {
    const next = {};

    if (form.name.trim().length < 2) next.name = 'El nombre debe tener al menos 2 caracteres.';
    if (form.name.length > 120) next.name = 'Máximo 120 caracteres.';
    if (form.description.trim().length < 5) next.description = 'La descripción debe tener al menos 5 caracteres.';
    if (form.description.length > 2000) next.description = 'Máximo 2000 caracteres.';
    if (form.price === '' || Number(form.price) < 0) next.price = 'Indica un precio válido (0 o superior).';
    if (form.category.trim().length < 2) next.category = 'La categoría debe tener al menos 2 caracteres.';
    if (form.seller.trim().length < 2) next.seller = 'El vendedor debe tener al menos 2 caracteres.';

    const images = form.images
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean);

    if (images.length > 10) next.images = 'Puedes añadir como máximo 10 imágenes.';

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function getPayload() {
    return {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category.trim(),
      status: form.status,
      seller: form.seller.trim(),
      images: form.images
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean)
    };
  }

  return { form, errors, change, validate, getPayload };
}
