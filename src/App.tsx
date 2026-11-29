import React, { Component, useCallback, useEffect, useMemo, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { AppHeader } from './components/AppHeader';
import { BottomNavAndAd } from './components/BottomNavAndAd';
import { DocumentModal } from './components/DocumentModal';
import { HomeView } from './components/HomeView';
import { PinLockScreen } from './components/PinLockScreen';
import { SeoFaqSection } from './components/SeoFaqSection';
import { SettingsView } from './components/SettingsView';
import { ToolsHubView } from './components/ToolsHubView';
import { VaultView } from './components/VaultView';
import { CameraScanTool } from './components/tools/CameraScanTool';
import { CompressTool } from './components/tools/CompressTool';
import { ESignLockTool } from './components/tools/ESignLockTool';
import { MergeSplitTool } from './components/tools/MergeSplitTool';
import { OcrExtractorTool } from './components/tools/OcrExtractorTool';
import { PdfToJpgTool } from './components/tools/PdfToJpgTool';
import { PhotoToPdfTool } from './components/tools/PhotoToPdfTool';
import { WatermarkTool } from './components/tools/WatermarkTool';
import type { AppSettings, TabId, ToolId, VaultDocument } from './types';
import { getTranslations } from './utils/i18n';
import { sendLocalNotification } from './utils/localNotifications';
import {
  deleteDocument,
  deleteDocumentsBulk,
  getAllDocuments,
  loadInitialDocuments,
  loadSettings,
  lockVaultDocument,
  renameVaultDocument,
  saveDocument,
  saveSettings,
  triggerDownloadBytes,
  unlockVaultDocument,
  updateDocumentTags,
} from './utils/vaultStorage';
import { exportVaultAsZip } from './utils/zipArchive';

class AppErrorBoundary extends Component<
  { children: React.ReactNode; onReset: () => void },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode; onReset: () => void }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected processing error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-800 rounded-2xl p-6 text-center space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Recovered from Processing Error
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onReset();
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
          >
            Return to Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [isPinUnlocked, setIsPinUnlocked] = useState(() => {
    const initial = loadSettings();
    return !(initial.appLockEnabled && initial.appPinHash);
  });
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [toolReturnTab, setToolReturnTab] = useState<TabId>('tools');
  const [docs, setDocs] = useState<VaultDocument[]>([]);
  const [loadingVault, setLoadingVault] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showWhatsappShareCard, setShowWhatsappShareCard] = useState(false);
  const [modalState, setModalState] = useState<{
    mode: 'preview' | 'lock' | 'unlock';
    doc: VaultDocument;
  } | null>(null);

  const t = useMemo(() => getTranslations(settings.language), [settings.language]);

  const notify = useCallback(
    (msg: string, pushTitle?: string) => {
      setToastMsg(msg);
      if (pushTitle) {
        void sendLocalNotification(pushTitle, msg, settings.notificationsEnabled);
      }
    },
    [settings.notificationsEnabled]
  );

  useEffect(() => {
    if (!toastMsg) return;
    const timer = setTimeout(() => setToastMsg(null), 3600);
    return () => clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    const handlePdfSaved = () => {
      setShowWhatsappShareCard(true);
    };
    window.addEventListener('purepdf:pdf-saved', handlePdfSaved);
    return () => window.removeEventListener('purepdf:pdf-saved', handlePdfSaved);
  }, []);

  useEffect(() => {
    if (!showWhatsappShareCard) return;
    const timer = setTimeout(() => setShowWhatsappShareCard(false), 14_000);
    return () => clearTimeout(timer);
  }, [showWhatsappShareCard]);

  // Sync Dark Mode class, theme-color meta tag & SEO document title
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
    document.documentElement.lang = settings.language;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.darkMode ? '#020617' : '#F8FAFC');
    }
    document.title =
      'PurePDF - Free Offline Photo to PDF Converter & Document Scanner (No Watermark)';
  }, [settings.darkMode, settings.language]);

  const refreshVault = useCallback(async () => {
    try {
      const loaded = await getAllDocuments();
      setDocs(loaded);
    } catch {
      notify('Unable to refresh local File Vault.');
    }
  }, [notify]);

  useEffect(() => {
    let active = true;
    loadInitialDocuments()
      .then((initial) => {
        if (active) setDocs(initial);
      })
      .catch(() => {
        if (active) setDocs([]);
      })
      .finally(() => {
        if (active) setLoadingVault(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    if (!next.appLockEnabled) {
      setIsPinUnlocked(true);
    }
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    setActiveTool(null);
  };

  const handleOpenTool = (tool: ToolId, fromTab: TabId) => {
    setToolReturnTab(fromTab);
    setActiveTab('tools');
    setActiveTool(tool);
  };

  const handleSaveToVault = async (doc: VaultDocument) => {
    try {
      await saveDocument(doc);
      await refreshVault();
      if (doc.mimeType === 'application/pdf' || doc.name.toLowerCase().endsWith('.pdf')) {
        setShowWhatsappShareCard(true);
      }
      const title =
        doc.category === 'compressed'
          ? 'PDF Compressed & Saved'
          : doc.category === 'watermarked'
            ? 'Watermark Applied'
            : 'Document Saved Locally';
      void sendLocalNotification(
        title,
        `"${doc.name}" stored privately in your offline File Vault.`,
        settings.notificationsEnabled
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save document to offline vault.');
      throw err;
    }
  };

  const handleExportZip = async () => {
    try {
      const currentDocs = await getAllDocuments();
      if (currentDocs.length === 0) {
        notify('File Vault is empty — save a document before exporting a ZIP archive.');
        return;
      }
      const { bytes, filename, fileCount } = await exportVaultAsZip(currentDocs, settings);
      triggerDownloadBytes(bytes, filename, 'application/zip');
      notify(
        `Exported all ${fileCount} vault files to "${filename}".`,
        'ZIP Archive Ready'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to build ZIP archive.');
    }
  };

  const handleExportSelectedZip = async (selectedDocs: VaultDocument[]) => {
    try {
      if (selectedDocs.length === 0) {
        notify('Select at least one document to export as ZIP.');
        return;
      }
      const { bytes, filename, fileCount } = await exportVaultAsZip(selectedDocs, settings, {
        filenamePrefix: 'PurePDF-Selected-Files',
      });
      triggerDownloadBytes(bytes, filename, 'application/zip');
      notify(
        `Exported ${fileCount} selected ${fileCount === 1 ? 'file' : 'files'} to "${filename}".`,
        'Selected ZIP Ready'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to export selected files as ZIP.');
    }
  };

  const handleBulkShareDocs = async (selectedDocs: VaultDocument[]) => {
    try {
      if (selectedDocs.length === 0) {
        notify('Select at least one document to share.');
        return;
      }
      const unlockedDocs = selectedDocs.filter((d) => !d.isLocked);
      if (unlockedDocs.length === 0) {
        notify('Unlock selected AES-encrypted files before sharing.');
        return;
      }
      const files = unlockedDocs.map(
        (d) => new File([new Uint8Array(d.data)], d.name, { type: d.mimeType })
      );
      if (navigator.share && navigator.canShare?.({ files })) {
        try {
          await navigator.share({
            title: `${files.length} PurePDF ${files.length === 1 ? 'Document' : 'Documents'}`,
            files,
          });
          return;
        } catch {
          // User canceled or share unsupported -> ZIP fallback
        }
      }
      if (unlockedDocs.length === 1) {
        triggerDownloadBytes(
          unlockedDocs[0].data,
          unlockedDocs[0].name,
          unlockedDocs[0].mimeType
        );
        notify(`Downloaded "${unlockedDocs[0].name}" for sharing.`);
        return;
      }
      const { bytes, filename, fileCount } = await exportVaultAsZip(unlockedDocs, settings, {
        filenamePrefix: 'PurePDF-Shared-Files',
      });
      triggerDownloadBytes(bytes, filename, 'application/zip');
      notify(`Packed ${fileCount} files into "${filename}" for easy sharing.`);
    } catch {
      notify('Unable to share selected documents.');
    }
  };

  const handleDownloadDoc = (doc: VaultDocument) => {
    try {
      if (doc.isLocked) {
        setModalState({ mode: 'unlock', doc });
        notify('Unlock this file with your password before downloading.');
        return;
      }
      triggerDownloadBytes(doc.data, doc.name, doc.mimeType);
      notify(`Downloading "${doc.name}".`);
    } catch {
      notify(`Unable to download "${doc.name}".`);
    }
  };

  const handleShareDoc = async (doc: VaultDocument) => {
    try {
      if (doc.isLocked) {
        setModalState({ mode: 'unlock', doc });
        notify('Unlock this file before sharing.');
        return;
      }
      const blob = new Blob([new Uint8Array(doc.data)], { type: doc.mimeType });
      const file = new File([blob], doc.name, { type: doc.mimeType });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ title: doc.name, files: [file] });
          return;
        } catch {
          // User canceled or share unsupported -> download fallback
        }
      }
      triggerDownloadBytes(doc.data, doc.name, doc.mimeType);
      notify(`Web Share unavailable in this context; downloaded "${doc.name}" for sharing.`);
    } catch {
      notify(`Unable to share "${doc.name}".`);
    }
  };

  const handlePrintDoc = (doc: VaultDocument) => {
    try {
      if (doc.isLocked) {
        setModalState({ mode: 'unlock', doc });
        notify('Unlock this file before printing.');
        return;
      }
      const blob = new Blob([new Uint8Array(doc.data)], { type: doc.mimeType });
      const url = URL.createObjectURL(blob);
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.src = url;
      document.body.appendChild(iframe);
      iframe.onload = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          window.print();
        }
        setTimeout(() => {
          URL.revokeObjectURL(url);
          iframe.remove();
        }, 60_000);
      };
      notify(`Prepared "${doc.name}" for printing.`);
    } catch {
      notify(`Unable to prepare "${doc.name}" for printing.`);
    }
  };

  const handleDeleteDoc = async (doc: VaultDocument) => {
    try {
      await deleteDocument(doc.id);
      await refreshVault();
      notify(`Deleted "${doc.name}" from File Vault.`);
    } catch {
      notify(`Failed to delete "${doc.name}".`);
    }
  };

  const handleBulkDeleteDocs = async (ids: string[]) => {
    try {
      const deletedCount = await deleteDocumentsBulk(ids);
      await refreshVault();
      if (deletedCount > 0) {
        notify(
          `Deleted ${deletedCount} selected ${deletedCount === 1 ? 'file' : 'files'} from File Vault.`
        );
      }
    } catch {
      notify('Failed to delete selected documents from File Vault.');
    }
  };

  const handleLockConfirm = async (doc: VaultDocument, password: string) => {
    await lockVaultDocument(doc, password);
    await refreshVault();
    notify(`Locked "${doc.name}" with AES-256 encryption.`);
  };

  const handleUnlockConfirm = async (doc: VaultDocument, password: string) => {
    await unlockVaultDocument(doc, password);
    await refreshVault();
    notify(`Unlocked "${doc.name}".`);
  };

  const handleUpdateTags = async (doc: VaultDocument, nextTags: string[]) => {
    try {
      await updateDocumentTags(doc, nextTags);
      await refreshVault();
    } catch {
      notify('Unable to update document tags.');
    }
  };

  const handleRenameDoc = async (doc: VaultDocument, nextName: string) => {
    try {
      const updated = await renameVaultDocument(doc, nextName);
      await refreshVault();
      notify(`Renamed to "${updated.name}".`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to rename document.');
    }
  };

  const renderToolSubPage = (tool: ToolId) => {
    const goBack = () => {
      setActiveTool(null);
      setActiveTab(toolReturnTab);
    };
    switch (tool) {
      case 'camera-scan':
        return (
          <CameraScanTool
            scanQuality={settings.scanQuality}
            backLabel={t.common.back}
            onBack={goBack}
            onSaveToVault={handleSaveToVault}
            onNotify={notify}
          />
        );
      case 'photo-to-pdf':
        return (
          <PhotoToPdfTool
            scanQuality={settings.scanQuality}
            backLabel={t.common.back}
            onBack={goBack}
            onSaveToVault={handleSaveToVault}
            onNotify={notify}
          />
        );
      case 'merge-split':
        return (
          <MergeSplitTool
            vaultDocs={docs}
            onBack={goBack}
            onSaveToVault={handleSaveToVault}
            onNotify={notify}
          />
        );
      case 'compress':
        return (
          <CompressTool
            vaultDocs={docs}
            onBack={goBack}
            onSaveToVault={handleSaveToVault}
            onNotify={notify}
          />
        );
      case 'esign-lock':
        return (
          <ESignLockTool
            vaultDocs={docs}
            onBack={goBack}
            onSaveToVault={handleSaveToVault}
            onNotify={notify}
          />
        );
      case 'ocr':
        return (
          <OcrExtractorTool
            onBack={goBack}
            onSaveToVault={handleSaveToVault}
            onNotify={notify}
          />
        );
      case 'pdf-to-jpg':
        return (
          <PdfToJpgTool
            vaultDocs={docs}
            onBack={goBack}
            onNotify={notify}
          />
        );
      case 'watermark':
        return (
          <WatermarkTool
            vaultDocs={docs}
            onBack={goBack}
            onSaveToVault={handleSaveToVault}
            onNotify={notify}
          />
        );
    }
  };

  const showPinScreen =
    settings.appLockEnabled && Boolean(settings.appPinHash) && !isPinUnlocked;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <AppHeader />

      {showPinScreen && settings.appPinHash && (
        <PinLockScreen
          expectedPinHash={settings.appPinHash}
          t={t}
          onUnlock={() => setIsPinUnlocked(true)}
        />
      )}

      {(showWhatsappShareCard || toastMsg) && (
        <div className="fixed bottom-[72px] left-4 right-4 sm:left-auto sm:right-4 z-50 sm:max-w-sm flex flex-col gap-2 items-stretch sm:items-end pointer-events-none">
          {showWhatsappShareCard && (
            <div
              role="region"
              aria-label="Share PurePDF on WhatsApp"
              className="pointer-events-auto rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/80 shadow-xl p-3 flex items-start gap-2.5"
            >
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                  Saved! Help a friend save ₹50 at cyber cafes — Share PurePDF on WhatsApp
                </p>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Scan & convert Photos to PDF 100% offline with zero watermark & zero login! Try PurePDF free: ${
                        typeof window !== 'undefined' ? window.location.origin : ''
                      }`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setShowWhatsappShareCard(false)}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Share on WhatsApp</span>
                  </a>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowWhatsappShareCard(false)}
                aria-label="Dismiss share prompt"
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {toastMsg && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-auto px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-medium shadow-lg"
            >
              {toastMsg}
            </div>
          )}
        </div>
      )}

      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 pt-2.5 sm:pt-4 pb-20">
        <AppErrorBoundary
          onReset={() => {
            setActiveTool(null);
            setActiveTab('home');
          }}
        >
          {loadingVault ? (
            <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.common.loadingVault}
            </div>
          ) : activeTab === 'tools' && activeTool ? (
            renderToolSubPage(activeTool)
          ) : activeTab === 'home' ? (
            <HomeView
              recentDocs={docs}
              t={t}
              onOpenTool={(tool) => handleOpenTool(tool, 'home')}
              onOpenVault={() => handleSelectTab('vault')}
              onPreviewDoc={(doc) => setModalState({ mode: 'preview', doc })}
              onDownloadDoc={handleDownloadDoc}
              onShareDoc={handleShareDoc}
              onRenameDoc={handleRenameDoc}
              onDeleteDoc={handleDeleteDoc}
            />
          ) : activeTab === 'tools' ? (
            <ToolsHubView
              t={t}
              onSelectTool={(tool) => handleOpenTool(tool, 'tools')}
            />
          ) : activeTab === 'vault' ? (
            <VaultView
              docs={docs}
              t={t}
              onPreview={(doc) => setModalState({ mode: 'preview', doc })}
              onShare={handleShareDoc}
              onPrint={handlePrintDoc}
              onRequestLockToggle={(doc) =>
                setModalState({ mode: doc.isLocked ? 'unlock' : 'lock', doc })
              }
              onUpdateTags={handleUpdateTags}
              onRename={handleRenameDoc}
              onScanFirst={() => handleOpenTool('camera-scan', 'vault')}
              onExportZip={handleExportZip}
              onExportSelectedZip={handleExportSelectedZip}
              onBulkShare={handleBulkShareDocs}
              onDownload={handleDownloadDoc}
              onDelete={handleDeleteDoc}
              onBulkDelete={handleBulkDeleteDocs}
            />
          ) : (
            <SettingsView
              settings={settings}
              docCount={docs.length}
              docs={docs}
              t={t}
              onUpdateSettings={handleUpdateSettings}
              onExportZip={handleExportZip}
              onBackupRestored={refreshVault}
              onLockNow={() => setIsPinUnlocked(false)}
              onNotify={notify}
            />
          )}

          {activeTab === 'home' && <SeoFaqSection />}
        </AppErrorBoundary>
      </main>

      <BottomNavAndAd activeTab={activeTab} t={t} onSelectTab={handleSelectTab} />

      {modalState && (
        <DocumentModal
          mode={modalState.mode}
          doc={modalState.doc}
          onClose={() => setModalState(null)}
          onConfirmLock={handleLockConfirm}
          onConfirmUnlock={handleUnlockConfirm}
          onDownload={handleDownloadDoc}
          onPrint={handlePrintDoc}
        />
      )}
    </div>
  );
}
