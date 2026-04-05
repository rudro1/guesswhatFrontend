import React from 'react';

const Loader = ({ message = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
    <div className="relative w-12 h-12">
      <div className="absolute inset-0 rounded-full border-2 border-[#1F2937]" />
      <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-500 border-r-purple-500 animate-spin" />
    </div>
    <p className="text-sm text-gray-500 font-medium">{message}</p>
  </div>
);

export default Loader;
