import clsx from 'clsx';

export default function Sidebar({ tab, setTab, tabs }) {
  return (
    <aside className="w-52 shrink-0 bg-white border-r border-slate-200 flex flex-col py-5 px-3 gap-1">
      <div className="px-3 mb-4">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Menu</p>
      </div>
      {tabs.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => setTab(id)}
          className={clsx(
            'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left',
            tab === id
              ? 'bg-blue-50 text-blue-700'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          )}
        >
          <Icon className="w-4 h-4 shrink-0" />
          {label}
        </button>
      ))}
    </aside>
  );
}
