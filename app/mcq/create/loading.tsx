export default function Loading() {
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background animate-pulse">
     
      {/* Navbar skeleton */}
      <div className="h-14 border-b flex items-center px-4 gap-4">
        <div className="h-8 w-40 bg-gray-300 rounded-md" />
        <div className="h-8 flex-1 bg-gray-200 rounded-md max-w-md" />
        <div className="h-8 w-24 bg-gray-300 rounded-md ml-auto" />
      </div>
 
      {/* Three panel layout */}
      <div className="flex flex-1 overflow-hidden">
       
        {/* LEFT SIDEBAR */}
        <div className="w-64 border-r p-3 space-y-3 overflow-y-auto">
          <div className="h-6 w-32 bg-gray-300 rounded" />
 
          {/* fake question list */}
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-10 bg-gray-200 rounded-lg" />
          ))}
        </div>
 
        {/* MIDDLE BUILDER */}
        <div className="flex-1 border-r p-4 space-y-4 overflow-y-auto">
 
          {/* question box */}
          <div className="h-24 bg-gray-200 rounded-xl" />
 
          {/* options */}
          <div className="grid grid-cols-2 gap-4">
            <div className="h-12 bg-gray-200 rounded-lg" />
            <div className="h-12 bg-gray-200 rounded-lg" />
            <div className="h-12 bg-gray-200 rounded-lg" />
            <div className="h-12 bg-gray-200 rounded-lg" />
          </div>
 
          {/* explanation area */}
          <div className="h-28 bg-gray-200 rounded-xl" />
 
          {/* save button */}
          <div className="h-10 w-32 bg-gray-300 rounded-md" />
        </div>
 
        {/* RIGHT EDITOR */}
        <div className="w-[40%] p-4 flex flex-col gap-3">
 
          {/* label */}
          <div className="h-4 w-24 bg-gray-300 rounded" />
 
          {/* editor skeleton */}
          <div className="flex-1 bg-gray-200 rounded-xl" />
 
          {/* toolbar mimic */}
          <div className="flex gap-2">
            <div className="h-8 w-8 bg-gray-300 rounded" />
            <div className="h-8 w-8 bg-gray-300 rounded" />
            <div className="h-8 w-8 bg-gray-300 rounded" />
            <div className="h-8 w-8 bg-gray-300 rounded" />
          </div>
        </div>
 
      </div>
    </div>
  );
}