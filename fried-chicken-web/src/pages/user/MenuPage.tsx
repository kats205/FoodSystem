import { useState } from 'react';
import { useQuery, useQueries } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { menuApi } from '../../api/menuApi';
import { CategoryFilter } from '../../components/menu/CategoryFilter';
import { ProductCard } from '../../components/menu/ProductCard';
import { ComboCard } from '../../components/menu/ComboCard';
import { VoucherSlider } from '../../components/menu/VoucherSlider';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import type { Product } from '../../types';

export default function MenuPage() {
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  const { data: categories = [], isLoading: catLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: menuApi.getCategories,
  });

  // Fetch products for each category
  const { data: combos = [], isLoading: comboLoading } = useQuery({
    queryKey: ['combos'],
    queryFn: menuApi.getCombos,
  });

  // Fetch products for all active categories (or single selected)
  const categoriesToFetch = selectedCategory
    ? categories.filter((c) => c.id === selectedCategory)
    : categories;

  const categoryProductQueries = useQueries({
    queries: categoriesToFetch.map((cat) => ({
      queryKey: ['products', cat.id],
      queryFn: () => menuApi.getProductsByCategory(cat.id),
      enabled: categories.length > 0,
    })),
  });

  const allProducts: Product[] = categoryProductQueries
    .flatMap((q) => q.data ?? []);

  const productsLoading = categoryProductQueries.some((q) => q.isLoading);

  // Search filter
  const filteredProducts = search
    ? allProducts.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase())
      )
    : allProducts;

  const filteredCombos = search
    ? combos.filter((c) =>
        c.name.toLowerCase().includes(search.toLowerCase())
      )
    : selectedCategory ? [] : combos; // hide combos when category selected

  const isLoading = catLoading || productsLoading || comboLoading;

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>
          Thực đơn
        </h1>
        <p className="mt-1" style={{ color: 'var(--color-text-secondary)' }}>
          Khám phá các món gà rán thơm ngon
        </p>
      </div>

      {/* Search */}
      <div className="relative mb-6" style={{ maxWidth: '400px' }}>
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-secondary)' }} />
        <input
          type="text"
          className="form-input"
          placeholder="Tìm món ăn..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ paddingLeft: '2.5rem' }}
        />
      </div>

      {/* Categories */}
      {!catLoading && categories.length > 0 && (
        <div className="mb-8">
          <CategoryFilter
            categories={categories}
            selected={selectedCategory}
            onSelect={setSelectedCategory}
          />
        </div>
      )}

      <VoucherSlider />

      {isLoading ? (
        <LoadingSpinner text="Đang tải thực đơn..." />
      ) : (
        <>
          {/* Products grid */}
          {filteredProducts.length > 0 && (
            <div className="mb-12">
              <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--color-text-primary)' }}>
                Sản phẩm
              </h2>
              <div
                className="grid gap-6"
                style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}
              >
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          )}

          {/* Combos section */}
          {filteredCombos.length > 0 && (
            <div className="mb-12">
              <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--color-text-primary)' }}>
                Combo tiết kiệm
              </h2>
              <div
                className="grid gap-6"
                style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}
              >
                {filteredCombos.map((combo) => (
                  <ComboCard key={combo.id} combo={combo} />
                ))}
              </div>
            </div>
          )}

          {/* Empty state */}
          {filteredProducts.length === 0 && filteredCombos.length === 0 && (
            <EmptyState
              title="Không tìm thấy món ăn"
              description={search ? `Không có kết quả cho "${search}"` : 'Danh mục này chưa có sản phẩm'}
            />
          )}
        </>
      )}
    </div>
  );
}
