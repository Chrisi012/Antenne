import { useState } from 'react';
import {
  Radio,
  Search,
  ChevronDown,
  ChevronRight,
  LineChart,
  Compass,
  Box,
  X,
} from 'lucide-react';
import type { Argomento, Modulo, TipoGrafico } from '../types/antenna';

interface SidebarProps {
  modules: Modulo[];
  selectedTopicId: string;
  onSelectTopic: (topic: Argomento) => void;
  isOpen: boolean;
  onClose: () => void;
}

function ChartBadge({ type }: { type: TipoGrafico }) {
  if (type === 'polare_2d') {
    return (
      <span
        title="Grafico Polare 2D"
        className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-amber-600/20"
      >
        <Compass className="h-2.5 w-2.5" />
        Polare
      </span>
    );
  }
  if (type === 'sferico_3d') {
    return (
      <span
        title="Superficie Sferica 3D"
        className="inline-flex items-center gap-1 rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 ring-1 ring-purple-600/20"
      >
        <Box className="h-2.5 w-2.5" />
        3D
      </span>
    );
  }
  return (
    <span
      title="Grafico Cartesiano 2D"
      className="inline-flex items-center gap-1 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 ring-1 ring-sky-600/20"
    >
      <LineChart className="h-2.5 w-2.5" />
      2D
    </span>
  );
}

export function Sidebar({
  modules,
  selectedTopicId,
  onSelectTopic,
  isOpen,
  onClose,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const normalizedQuery = query.trim().toLowerCase();

  const toggleModule = (modName: string) => {
    setCollapsed((prev) => ({ ...prev, [modName]: !prev[modName] }));
  };

  return (
    <>
      {/* Backdrop on mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-80 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-slate-900">
                Antenne e Propagazione
              </h1>
              <p className="text-xs text-slate-500">
                Laboratorio didattico interattivo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
            aria-label="Chiudi menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search */}
        <div className="border-b border-slate-100 px-3 py-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cerca argomento..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Modules & Topics */}
        <nav className="flex-1 space-y-2 overflow-y-auto p-3">
          {modules.map((mod) => {
            const filteredTopics = mod.argomenti.filter(
              (arg) =>
                !normalizedQuery ||
                arg.titolo.toLowerCase().includes(normalizedQuery) ||
                mod.modulo.toLowerCase().includes(normalizedQuery)
            );

            if (filteredTopics.length === 0) return null;

            const isCollapsed = collapsed[mod.modulo] && !normalizedQuery;

            return (
              <div key={mod.modulo} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleModule(mod.modulo)}
                  className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs font-semibold tracking-wide text-slate-600 hover:bg-slate-100"
                >
                  <span className="line-clamp-2">{mod.modulo}</span>
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  )}
                </button>

                {!isCollapsed && (
                  <ul className="space-y-0.5 pl-1">
                    {filteredTopics.map((arg) => {
                      const active = arg.id === selectedTopicId;
                      return (
                        <li key={arg.id}>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectTopic(arg);
                              onClose();
                            }}
                            className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                              active
                                ? 'bg-indigo-50 font-semibold text-indigo-700 ring-1 ring-indigo-600/20'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <span className="leading-snug">{arg.titolo}</span>
                            <ChartBadge type={arg.tipo_grafico} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-slate-200 px-4 py-2.5 text-[11px] text-slate-400">
          {modules.length} moduli &middot;{' '}
          {modules.reduce((acc, m) => acc + m.argomenti.length, 0)} argomenti
        </div>
      </aside>
    </>
  );
}
