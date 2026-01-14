import DashboardLayout from "../Dashboard/Dashboard_Layout";
import MyAnalysis from "./MyAnalysis";
import  TableView  from "./TableView";

const MyAnalysisPage = () => {
  return (
    <DashboardLayout>
      {/* Card View Section */}
      <MyAnalysis />
      
      {/* Divider */}
      <div className="my-12 px-6 lg:px-12 max-w-7xl mx-auto">
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t-2 border-gray-200"></div>
          </div>
          <div className="relative flex justify-center">
            <span className="bg-gray-50 px-6 py-2 text-sm font-semibold text-gray-500 uppercase tracking-wider rounded-full border-2 border-gray-200">
              Table View
            </span>
          </div>
        </div>
      </div>
      
      {/* Table View Section */}
      <div className="px-6 lg:px-12 max-w-7xl mx-auto pb-12">
        <TableView />
      </div>
    </DashboardLayout>
  );
};

export default MyAnalysisPage;