import React, { useEffect, useState, useMemo } from "react";
import {
  Layout,
  Plus,
  Search,
  Terminal,
  Cpu,
  Activity,
  Layers,
  Zap,
  BarChart,
  Github,
  Globe,
  PlusCircle,
} from "lucide-react";
import { useApiStore } from "./store";
import ApiGenerator from "./components/ApiGenerator";
import ApiCard from "./components/ApiCard";
import ApiDetailsModal from "./components/ApiDetailsModal";
import TestApiModal from "./components/TestApiModal";
import { ApiEndpoint } from "./types";

const App: React.FC = () => {
  const { apis, isLoading, fetchApis } = useApiStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedApiForDetails, setSelectedApiForDetails] = useState<
    string | null
  >(null);
  const [selectedApiForTest, setSelectedApiForTest] =
    useState<ApiEndpoint | null>(null);
  const [showGenerator, setShowGenerator] = useState(false);

  useEffect(() => {
    fetchApis();
  }, []);

  const filteredApis = useMemo(() => {
    return apis.filter(
      (api) =>
        api.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        api.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [apis, searchQuery]);

  const stats = useMemo(() => {
    const totalCalls = apis.reduce(
      (acc, api) => acc + (api.usage_count || 0),
      0
    );
    const mostUsed =
      apis.length > 0
        ? [...apis].sort(
            (a, b) => (b.usage_count || 0) - (a.usage_count || 0)
          )[0]
        : null;
    return {
      totalApis: apis.length,
      totalCalls,
      mostUsedName: mostUsed?.name || "N/A",
      avgCalls: apis.length > 0 ? (totalCalls / apis.length).toFixed(1) : 0,
    };
  }, [apis]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 via-white to-blue-50/30">
      {/* Top Navbar */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200/50 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
                <Cpu className="w-6 h-6" />
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="text-lg font-extrabold tracking-tight text-gray-900">
                  AI <span className="text-blue-600">Generator</span>
                </span>
                <span className="text-xs text-gray-500">API Platform</span>
              </div>
            </div>

            <div className="hidden md:flex items-center bg-gray-100/80 rounded-full px-4 py-2 w-96 border border-gray-200/50 focus-within:border-blue-400 focus-within:bg-white focus-within:shadow-md transition-all">
              <Search className="w-4 h-4 text-gray-400 mr-2" />
              <input
                type="text"
                placeholder="Search endpoints..."
                className="bg-transparent border-none outline-none text-sm w-full"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowGenerator(true)}
                className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-5 py-2 rounded-xl text-sm font-bold flex items-center shadow-lg shadow-blue-200 hover:shadow-xl hover:from-blue-700 hover:to-blue-800 active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4 mr-2" />
                New API
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* Hero Section with Stats */}
          <div className="mb-12">
            <div className="mb-8">
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                API Dashboard
              </h1>
              <p className="text-lg text-gray-600">
                Manage and monitor your AI-powered API endpoints
              </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  label: "Total APIs",
                  value: stats.totalApis,
                  icon: Layers,
                  color: "text-blue-500",
                  bg: "bg-blue-50",
                  border: "border-blue-200/50",
                },
                {
                  label: "Total Calls",
                  value: stats.totalCalls,
                  icon: Zap,
                  color: "text-amber-500",
                  bg: "bg-amber-50",
                  border: "border-amber-200/50",
                },
                {
                  label: "Most Used",
                  value: stats.mostUsedName,
                  icon: Activity,
                  color: "text-emerald-500",
                  bg: "bg-emerald-50",
                  border: "border-emerald-200/50",
                },
                {
                  label: "Avg Requests",
                  value: stats.avgCalls,
                  icon: BarChart,
                  color: "text-purple-500",
                  bg: "bg-purple-50",
                  border: "border-purple-200/50",
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className={`bg-white border ${s.border} p-6 rounded-2xl shadow-sm hover:shadow-md transition-all hover:border-current`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`${s.bg} p-3 rounded-xl`}>
                      <s.icon className={`w-5 h-5 ${s.color}`} />
                    </div>
                    <span
                      className={`text-xs font-bold ${s.color} opacity-50 uppercase tracking-widest`}
                    >
                      {s.label}
                    </span>
                  </div>
                  <div className="text-3xl font-black text-gray-900 truncate">
                    {s.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {/* API List Grid */}
            <div className="lg:col-span-2 xl:col-span-3">
              <div className="mb-8">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      Your Endpoints
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                      Manage and monitor all your AI-powered API endpoints
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-gray-400 bg-gray-100/50 px-4 py-2 rounded-full">
                    {filteredApis.length} endpoints
                  </span>
                </div>
              </div>

              {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                      key={i}
                      className="bg-white border border-gray-100 rounded-2xl p-6 h-64 animate-pulse"
                    >
                      <div className="flex items-center space-x-4 mb-6">
                        <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                        <div className="space-y-2 flex-1">
                          <div className="w-24 h-4 bg-gray-200 rounded"></div>
                          <div className="w-32 h-3 bg-gray-100 rounded"></div>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="w-full h-8 bg-gray-100 rounded"></div>
                        <div className="w-full h-8 bg-gray-100 rounded"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredApis.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-20 text-center">
                  <div className="bg-gray-100/50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 text-gray-400">
                    <Terminal className="w-10 h-10" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">
                    No endpoints found
                  </h3>
                  <p className="text-gray-600 max-w-sm mx-auto mt-3">
                    Create your first API endpoint to get started. Use the
                    generator tool on the left to design a custom AI-powered
                    endpoint.
                  </p>
                  <button
                    onClick={() => setShowGenerator(true)}
                    className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition-all"
                  >
                    Create First API
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredApis.map((api) => (
                    <ApiCard
                      key={api.id}
                      api={api}
                      onView={() => setSelectedApiForDetails(api.name)}
                      onTest={() => setSelectedApiForTest(api)}
                      onDelete={() => {}}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-white/50 backdrop-blur-sm border-t border-gray-200/50 py-12 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="border-t border-gray-200/50 pt-8 text-center text-sm text-gray-500">
            <p>
              © 2025 AI API Generator Platform. Empowering developers with
              intelligent API creation.
            </p>
          </div>
        </div>
      </footer>

      {/* Modals */}
      {selectedApiForDetails && (
        <ApiDetailsModal
          apiName={selectedApiForDetails}
          onClose={() => setSelectedApiForDetails(null)}
        />
      )}

      {selectedApiForTest && (
        <TestApiModal
          api={selectedApiForTest}
          onClose={() => setSelectedApiForTest(null)}
        />
      )}

      {/* API Generator Modal */}
      {showGenerator && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/30 backdrop-blur-sm">
          <div
            className="bg-white w-full max-w-4xl h-screen overflow-y-auto shadow-2xl transition-transform duration-300 ease-out transform translate-x-0"
            style={{
              animation: "slideInRight 0.3s ease-out",
            }}
          >
            <style>{`
              @keyframes slideInRight {
                from {
                  transform: translateX(100%);
                  opacity: 0;
                }
                to {
                  transform: translateX(0);
                  opacity: 1;
                }
              }
            `}</style>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-8 py-6 flex items-center justify-between z-10">
              <h2 className="text-2xl font-bold text-gray-900">
                Generate New API
              </h2>
              <button
                onClick={() => setShowGenerator(false)}
                className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <Plus className="w-6 h-6 rotate-45" />
              </button>
            </div>
            <div className="p-8">
              <ApiGenerator onSuccess={() => setShowGenerator(false)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
