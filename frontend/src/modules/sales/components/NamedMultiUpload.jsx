import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FilePlus2, Plus, Trash2, Upload, X } from "lucide-react";

const splitFileName = (name = "") => {
  const dot = name.lastIndexOf(".");
  return dot > 0
    ? { base: name.slice(0, dot), ext: name.slice(dot) }
    : { base: name, ext: "" };
};

const formatBytes = (bytes) => {
  if (!Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const withCustomName = (file, customName) => {
  const { ext } = splitFileName(file.name);
  const base = customName.trim().replace(/[\\/:*?"<>|]/g, "-");
  const finalName = base
    ? `${base}${ext && base.toLowerCase().endsWith(ext.toLowerCase()) ? "" : ext}`
    : file.name;
  if (finalName === file.name) return file;
  return new File([file], finalName, {
    type: file.type,
    lastModified: file.lastModified,
  });
};

/**
 * Multi-file picker that lets the user give each file a custom display name
 * before it is handed to the existing upload handler. The file extension is
 * preserved, so renamed files work with backend FormData uploads unchanged.
 */
const NamedMultiUpload = forwardRef(function NamedMultiUpload(
  {
    onChange,
    label = "Add files",
    icon: Icon = FilePlus2,
    iconSize = 14,
    buttonClassName = "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-emerald-500/30 bg-emerald-500/5 px-3 py-1.5 text-xs font-semibold text-emerald-400 transition-colors duration-150 hover:border-emerald-400/60 hover:bg-emerald-500/10",
    accept,
    disabled = false,
    renderTrigger,
    title = "Name & attach files",
  },
  ref,
) {
  const inputRef = useRef(null);
  const idCounter = useRef(0);
  const [staged, setStaged] = useState([]);
  const [open, setOpen] = useState(false);

  const openPicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  useImperativeHandle(
    ref,
    () => ({
      open: () => {
        if (disabled) return;
        inputRef.current?.click();
      },
    }),
    [disabled],
  );

  const handleFiles = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      setStaged((previous) => [
        ...previous,
        ...files.map((file) => ({
          id: `${Date.now()}-${++idCounter.current}`,
          file,
          name: splitFileName(file.name).base,
        })),
      ]);
      setOpen(true);
    }
    event.target.value = "";
  };

  const updateName = (id, name) => {
    setStaged((previous) =>
      previous.map((item) => (item.id === id ? { ...item, name } : item)),
    );
  };

  const removeItem = (id) => {
    setStaged((previous) => previous.filter((item) => item.id !== id));
  };

  const cancel = () => {
    setStaged([]);
    setOpen(false);
  };

  const confirm = () => {
    if (staged.length === 0) return;
    const namedFiles = staged.map(({ file, name }) => withCustomName(file, name));
    onChange?.({ target: { files: namedFiles, value: "" } });
    setStaged([]);
    setOpen(false);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={accept}
        className="hidden"
        disabled={disabled}
        onChange={handleFiles}
      />

      {renderTrigger ? (
        renderTrigger({ onClick: openPicker, disabled })
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={openPicker}
          className={`${buttonClassName}${disabled ? " cursor-not-allowed opacity-50" : ""}`}
        >
          <Icon size={iconSize} />
          {label}
        </button>
      )}

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div
            className="overlay-in absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={cancel}
            aria-hidden
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="named-multi-upload-title"
            className="relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400">
                  Named multi upload
                </p>
                <h2
                  id="named-multi-upload-title"
                  className="mt-1 text-base font-semibold text-zinc-100"
                >
                  {title}
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Give each file a name before attaching. The original extension is kept.
                </p>
              </div>
              <button
                type="button"
                onClick={cancel}
                className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 text-zinc-400 hover:text-zinc-100"
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>

            <div className="erp-scrollbar flex-1 space-y-3 overflow-y-auto p-5">
              {staged.length === 0 ? (
                <p className="rounded-xl border border-dashed border-zinc-800 px-4 py-6 text-center text-sm text-zinc-500">
                  No files staged. Choose files to name and attach.
                </p>
              ) : (
                staged.map((item, index) => {
                  const { ext } = splitFileName(item.file.name);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-3 text-[11px] text-zinc-500">
                        <span className="font-semibold uppercase tracking-[0.12em] text-zinc-400">
                          File {index + 1}
                        </span>
                        <div className="flex items-center gap-3">
                          <span>{formatBytes(item.file.size)}</span>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove file ${index + 1}`}
                            className="rounded-md p-1 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <label
                        htmlFor={`named-upload-${item.id}`}
                        className="mt-2 block text-xs font-medium text-zinc-400"
                      >
                        Display name
                      </label>
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          id={`named-upload-${item.id}`}
                          type="text"
                          value={item.name}
                          onChange={(e) => updateName(item.id, e.target.value)}
                          placeholder="Enter file name"
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-emerald-500/50"
                        />
                        {ext && (
                          <span className="shrink-0 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 font-mono text-xs text-zinc-400">
                            {ext}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 truncate text-[11px] text-zinc-600">
                        Original: {item.file.name}
                      </p>
                    </div>
                  );
                })
              )}

              <button
                type="button"
                onClick={openPicker}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <Plus size={14} /> Add more files
              </button>
            </div>

            <div className="flex justify-end gap-2 border-t border-zinc-800 px-5 py-4">
              <button
                type="button"
                onClick={cancel}
                className="rounded-xl border border-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirm}
                disabled={staged.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Upload size={14} /> Attach {staged.length} file{staged.length === 1 ? "" : "s"}
              </button>
            </div>
          </div>
          </div>,
          document.body,
        )}
    </>
  );
});

export default NamedMultiUpload;
