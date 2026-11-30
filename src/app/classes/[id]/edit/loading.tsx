export default function EditClassLoading() {
  return (
    <div className="min-h-screen bg-[#F0F4F8] dark:bg-[#0B0F19] pt-20 pb-16 px-4 sm:px-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <div className="h-60 rounded-3xl bg-white dark:bg-[#1E1F20] animate-pulse" />
          <div className="h-72 rounded-3xl bg-white dark:bg-[#1E1F20] animate-pulse" />
        </div>
        <div className="lg:col-span-7">
          <div className="h-[460px] rounded-3xl bg-white dark:bg-[#1E1F20] animate-pulse" />
        </div>
      </div>
    </div>
  );
}
