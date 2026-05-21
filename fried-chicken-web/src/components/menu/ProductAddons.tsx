import { useState, useEffect } from 'react';
import { useQuery, useQueries } from '@tanstack/react-query';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { menuApi } from '../../api/menuApi';
import type { Product, ProductVariant } from '../../types';

export interface AddonItem {
  product: Product;
  variant: ProductVariant;
  selected: boolean;
}

interface Props {
  currentProduct: Product;
  onAddonsChange: (selectedItems: { sellableItemId: number; quantity: number }[]) => void;
}

export function ProductAddons({ currentProduct, onAddonsChange }: Props) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});

  // 1. Lấy danh mục
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: menuApi.getCategories,
  });

  // Tìm ID của Món Ăn Kèm, Thức Uống, Sốt Chấm
  const sideCatId = categories.find((c) => c.name.toLowerCase().includes('món ăn kèm'))?.id;
  const drinkCatId = categories.find((c) => c.name.toLowerCase().includes('thức uống'))?.id;
  const sauceCatId = categories.find((c) => c.name.toLowerCase().includes('sốt chấm'))?.id;

  const isSideDish = currentProduct.categoryId === sideCatId;
  const isDrink = currentProduct.categoryId === drinkCatId;
  const isSauce = currentProduct.categoryId === sauceCatId;
  const isMainDish = !isSideDish && !isDrink && !isSauce;

  let catsToFetch: number[] = [];
  if (isMainDish) {
    catsToFetch = categories.map((c) => c.id);
  } else if (isSideDish) {
    catsToFetch = [drinkCatId, sauceCatId].filter(Boolean) as number[];
  }

  // 2. Lấy sản phẩm của các danh mục này
  const productQueries = useQueries({
    queries: catsToFetch.map((id) => ({
      queryKey: ['products', id],
      queryFn: () => menuApi.getProductsByCategory(id),
      enabled: !!id,
    })),
  });

  const isLoading = productQueries.some((q) => q.isLoading);

  // 3. Phân nhóm thành danh sách addon theo danh mục
  const groupedAddons: Record<string, { product: Product; variant: ProductVariant }[]> = {};
  
  if (!isLoading) {
    productQueries.forEach((q, index) => {
      const catId = catsToFetch[index];
      const categoryName = categories.find(c => c.id === catId)?.name || 'Khác';
      
      const products = q.data ?? [];
      products.forEach((p) => {
        if (p.id === currentProduct.id) return; // Không hiển thị chính nó

        p.variants?.forEach((v) => {
          if (p.categoryId === sauceCatId) {
            if (['2 Gói', '4 Gói', '6 Gói'].includes(v.size || '')) {
              groupedAddons[categoryName] = groupedAddons[categoryName] || [];
              groupedAddons[categoryName].push({ product: p, variant: v });
            }
          } else {
            groupedAddons[categoryName] = groupedAddons[categoryName] || [];
            groupedAddons[categoryName].push({ product: p, variant: v });
          }
        });
      });
    });
  }

  // Báo cáo thay đổi ra ngoài
  useEffect(() => {
    const selected = Array.from(selectedIds).map((id) => ({
      sellableItemId: id,
      quantity: 1, // Mặc định số lượng 1 cho món thêm
    }));
    onAddonsChange(selected);
  }, [selectedIds, onAddonsChange]);

  const toggle = (sellableItemId: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(sellableItemId)) next.delete(sellableItemId);
      else next.add(sellableItemId);
      return next;
    });
  };

  if (Object.keys(groupedAddons).length === 0) return null;

  const toggleCat = (catName: string) => {
    setExpandedCats(prev => ({
      ...prev,
      [catName]: prev[catName] === false ? true : false // Mặc định là true (đóng khi false)
    }));
  };

  return (
    <div className="mt-8 border-t pt-6" style={{ borderColor: 'var(--color-border)' }}>
      <h3 className="text-lg font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>
        Mua thêm (Không bắt buộc)
      </h3>

      <div className="flex flex-col gap-4 mt-4 w-full">
        {Object.entries(groupedAddons).map(([catName, addons]) => {
          const isExpanded = expandedCats[catName] !== false; // Mặc định mở
          
          return (
            <div key={catName} className="border rounded-xl overflow-hidden" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-canvas)' }}>
              <button
                className="w-full flex items-center justify-between p-4 font-bold text-left transition-colors"
                style={{ backgroundColor: 'var(--color-canvas-warm)' }}
                onClick={() => toggleCat(catName)}
              >
                <span style={{ color: 'var(--color-text-primary)' }}>{catName}</span>
                {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>
              
              {isExpanded && (
                <div className="flex flex-col gap-3 p-4">
                  {addons.map(({ product, variant }) => {
                    const isSelected = selectedIds.has(variant.sellableItemId);
                    const nameStr = [product.name, variant.size, variant.sauce]
                      .filter((s) => s && s !== 'Mặc định')
                      .join(' - ');

                    return (
                      <label
                        key={variant.sellableItemId}
                        className="flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors w-full"
                        style={{
                          borderColor: isSelected ? 'var(--color-primary)' : 'var(--color-border)',
                          backgroundColor: isSelected ? 'rgba(220, 38, 38, 0.02)' : 'transparent',
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggle(variant.sellableItemId)}
                            className="w-5 h-5"
                            style={{ accentColor: 'var(--color-primary)' }}
                          />
                          <div className="flex items-center gap-3">
                            {product.imageUrl ? (
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: '4px' }}
                              />
                            ) : (
                              <div style={{ width: 40, height: 40, backgroundColor: 'var(--color-border)', borderRadius: '4px' }} />
                            )}
                            <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
                              {nameStr}
                            </span>
                          </div>
                        </div>
                        <span className="font-semibold" style={{ color: 'var(--color-primary)' }}>
                          +{variant.price.toLocaleString('vi-VN')}đ
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
