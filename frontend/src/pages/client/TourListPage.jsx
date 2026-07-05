import { Search, FilterX, Map as MapIcon, Tags } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { tourApi } from "../../api/tourApi";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import TourCard from "../../components/tour/TourCard";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import { getErrorMessage, getItems, getPagination, getPayload } from "../../utils/apiResponse";

export default function TourListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
  const [tours, setTours] = useState([]);
  const [regions, setRegions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 9, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [filtersLoading, setFiltersLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(
    () => ({
      page: Number(searchParams.get("page")) || 1,
      limit: 9,
      keyword: searchParams.get("keyword") || undefined,
      ma_danh_muc: searchParams.get("ma_danh_muc") || undefined,
      ma_khu_vuc: searchParams.get("ma_khu_vuc") || undefined,
    }),
    [searchParams]
  );

  useEffect(() => {
    setKeyword(searchParams.get("keyword") || "");
  }, [searchParams]);

  useEffect(() => {
    let alive = true;

    async function fetchFilters() {
      try {
        setFiltersLoading(true);
        const response = await tourApi.getFilters();
        const payload = getPayload(response);
        if (alive) {
          setRegions(payload?.regions || []);
          setCategories(payload?.categories || []);
        }
      } catch {
        if (alive) {
          setRegions([]);
          setCategories([]);
        }
      } finally {
        if (alive) setFiltersLoading(false);
      }
    }

    fetchFilters();

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;

    async function fetchTours() {
      try {
        setLoading(true);
        setError("");
        const response = await tourApi.getTours(query);
        if (alive) {
          setTours(getItems(response, ["tours"]));
          setPagination(getPagination(response));
        }
      } catch (err) {
        if (alive) setError(getErrorMessage(err, "Không thể tải danh sách tour"));
      } finally {
        if (alive) setLoading(false);
      }
    }

    fetchTours();

    return () => {
      alive = false;
    };
  }, [query]);

  function updateParams(next) {
    const params = new URLSearchParams(searchParams);

    Object.entries(next).forEach(([key, value]) => {
      if (value === undefined || value === null || value === "") params.delete(key);
      else params.set(key, value);
    });

    setSearchParams(params);
  }

  function handleSearch(event) {
    event.preventDefault();
    updateParams({ keyword: keyword.trim(), page: 1 });
  }

  function clearFilters() {
    setKeyword("");
    setSearchParams({});
  }

  const regionOptions = useMemo(() => {
    return [
      { value: "", label: "Tất cả khu vực" },
      ...regions.map((r) => ({ value: r.ma_khu_vuc, label: r.ten_khu_vuc })),
    ];
  }, [regions]);

  const categoryOptions = useMemo(() => {
    return [
      { value: "", label: "Tất cả danh mục" },
      ...categories.map((c) => ({ value: c.ma_danh_muc, label: c.ten_danh_muc })),
    ];
  }, [categories]);

  return (
    <div className="space-y-5 lg:space-y-8">
      <section className="rounded-lg border border-border bg-card p-4 sm:p-4 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-text-primary tracking-tight">Danh sách Tour</h1>
          <p className="mt-2 text-base text-text-secondary max-w-2xl">Khám phá và tìm kiếm những hành trình du lịch phù hợp nhất với bạn.</p>
        </div>

        <form onSubmit={handleSearch} className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px_220px_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" size={20} />
            <Input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              className="pl-12 bg-slate-50 hover:bg-slate-100 focus:bg-white text-base"
              placeholder="Nhập tên tour hoặc điểm đến..."
            />
          </div>

          <div className="relative">
            <MapIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary z-10" size={18} />
            <Select
              className="pl-11 bg-slate-50 hover:bg-slate-100 focus:bg-white text-base"
              value={searchParams.get("ma_khu_vuc") || ""}
              onChange={(event) => updateParams({ ma_khu_vuc: event.target.value, page: 1 })}
              disabled={filtersLoading}
              options={regionOptions}
            />
          </div>

          <div className="relative">
            <Tags className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary z-10" size={18} />
            <Select
              className="pl-11 bg-slate-50 hover:bg-slate-100 focus:bg-white text-base"
              value={searchParams.get("ma_danh_muc") || ""}
              onChange={(event) => updateParams({ ma_danh_muc: event.target.value, page: 1 })}
              disabled={filtersLoading}
              options={categoryOptions}
            />
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full lg:w-auto px-8">
            Tìm kiếm
          </Button>
          <Button type="button" variant="outline" size="lg" className="w-full lg:w-auto px-6" onClick={clearFilters}>
            <FilterX size={20} className="mr-2" />
            Xóa lọc
          </Button>
        </form>
      </section>

      {loading && (
        <div className="py-10">
          <LoadingSpinner />
        </div>
      )}
      
      {!loading && error && (
        <div className="py-10">
          <EmptyState title="Không thể tải tour" description={error} />
        </div>
      )}
      
      {!loading && !error && tours.length === 0 && (
        <div className="py-10">
          <EmptyState title="Không tìm thấy tour" description="Thử thay đổi từ khóa, khu vực hoặc danh mục." />
        </div>
      )}
      
      {!loading && !error && tours.length > 0 && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tours.map((tour) => (
              <TourCard key={tour.ma_tour} tour={tour} />
            ))}
          </div>
          {pagination.totalPages > 1 && (
            <div className="pt-4 flex justify-center">
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={(page) => updateParams({ page })}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
