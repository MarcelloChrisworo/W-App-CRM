import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search } from 'lucide-react';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Branch } from '../types';

export function BranchesPage() {
  const navigate = useNavigate();
  const { selectedBranch, setSelectedBranch } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const params = new URLSearchParams({ lat: '-6.2607', lng: '106.8135' });
    if (query.trim()) params.set('q', query.trim());
    apiFetch<Branch[]>(`/branches?${params.toString()}`)
      .then(setBranches)
      .catch(() => {});
  }, [query]);

  return (
    <MobileShell bgClassName="bg-[#FAF8F5]">
      <div className="px-6 pb-8">
        <TopBackHeader title="Pilih gerai Wangsa" />

        <div className="mt-2 relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#77716B]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama gerai atau lokasi"
            className="w-full rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] pl-11 pr-4 py-3 text-[13px] text-[#292521] placeholder:text-[#77716B] focus:outline-none focus:border-[#5A3526]"
          />
        </div>

        <h2 className="mt-6 text-[18px] font-bold text-[#292521]">Dekat denganmu</h2>

        <div className="mt-3.5 space-y-3.5">
          {branches.map((branch) => {
            const isSelected = selectedBranch?.id === branch.id;
            return (
              <div
                key={branch.id}
                className={`rounded-[22px] bg-[#FFFFFF] p-4 border wangsa-shadow ${
                  isSelected ? 'border-[#5A3526]' : 'border-[#EEE8E1]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <MapPin size={18} className="text-[#5A3526]" />
                  {branch.distanceKm !== null && branch.distanceKm !== undefined && (
                    <span className="text-[12px] font-medium text-[#77716B]">
                      {String(branch.distanceKm).replace('.', ',')} km
                    </span>
                  )}
                </div>

                <h3 className="mt-2.5 text-[16px] font-bold text-[#292521]">
                  {branch.branchName}
                </h3>
                <p className="mt-1 text-[12px] text-[#77716B]">{branch.address}</p>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[12px] font-medium text-[#66866B]">
                    Buka {branch.openHours}
                  </span>
                  <span className="px-3 py-1 rounded-[10px] bg-[#F8F4EC] text-[12px] font-bold text-[#5A3526]">
                    {branch.estimatedPrepRange}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedBranch(branch);
                    navigate(-1);
                  }}
                  className={`mt-3.5 w-full py-3 rounded-[12px] text-[13px] font-bold transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#5A3526] text-white'
                      : 'bg-[#FFFFFF] border border-[#EEE8E1] text-[#5A3526] hover:bg-[#F8F4EC]'
                  }`}
                >
                  {isSelected ? 'Gerai terpilih' : 'Pilih gerai'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </MobileShell>
  );
}
