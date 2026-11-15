import { useMemo, useState } from 'react';
import { Menu, Radio } from 'lucide-react';
import { loadModules } from './utils/dataLoader';
import { Sidebar } from './components/Sidebar';
import { TopicView } from './components/TopicView';
import type { Argomento } from './types/antenna';

export function App() {
  const modules = useMemo(() => loadModules(), []);

  const firstSelection = useMemo(() => {
    for (const mod of modules) {
      if (mod.argomenti.length > 0) {
        return { moduleName: mod.modulo, argomento: mod.argomenti[0] };
      }
    }
    return null;
  }, [modules]);

  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    () => firstSelection?.argomento.id ?? ''
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentSelection = useMemo(() => {
    for (const mod of modules) {
      const found = mod.argomenti.find((a) => a.id === selectedTopicId);
      if (found) {
        return { moduleName: mod.modulo, argomento: found };
      }
    }
    return firstSelection;
  }, [modules, selectedTopicId, firstSelection]);

  const handleSelectTopic = (topic: Argomento) => {
    setSelectedTopicId(topic.id);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar
        modules={modules}
        selectedTopicId={currentSelection?.argomento.id ?? ''}
        onSelectTopic={handleSelectTopic}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Mobile top bar */}
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
            aria-label="Apri menu argomenti"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-indigo-600" />
            <span className="truncate text-sm font-semibold text-slate-900">
              {currentSelection?.argomento.titolo ?? 'Antenne e Propagazione'}
            </span>
          </div>
        </header>

        {/* Main scrollable workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {currentSelection ? (
            <TopicView
              moduleName={currentSelection.moduleName}
              argomento={currentSelection.argomento}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              Nessun file JSON trovato in <code>src/data/</code>.
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
