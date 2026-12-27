"use client";

import { use } from "react";
import ProductEditor from "@/components/Application/Admin/ProductEditor";

export default function EditProductPage({ params }) {
  const { id } = use(params);
  return <ProductEditor productId={id} />;
}
