import { motion, AnimatePresence } from "framer-motion";
import { User, Lock, LogOut, FileText } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import api from "@/api/axiosInstance";
import { useAuthStore } from "@/store/useAuthStore";

const getInitials = (name: string) => {
    return name
        .split(" ")
        .map(word => word[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
};

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
    const { logout, user } = useAuthStore();
    const navigate = useNavigate()
    const handleLogout = async () => {
        console.log("Logging out...");
        logout();

        try {
            const response = await api.post('api/auth/logout');
            console.log(response.data.message);
            navigate("/signin")
        } catch (err) {
            console.error(err);
        }
    };

    const UserData = {
        name: user?.name || "N/A",
        email: user?.email || "N/A",
        user_id: user?.user_id || "N/A"
    };
    return (
        <div className="min-h-screen bg-gradient-to-b from-teal-50 via-cyan-50 to-white">
            {/* Navbar */}
            <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-6 py-4">
                    <div className="flex items-center justify-between">
                        {/* Logo */}
                        <div className="flex items-center gap-8">
                            <div className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                                <Link to="/dashboard" className="flex items-center gap-2">
                                    <div className="w-9 h-9 rounded-xl bg-linear-to-br from-teal-600 to-cyan-600 flex items-center justify-center">
                                        <FileText className="w-5 h-5 text-white" />
                                    </div>
                                    <span className="text-xl font-semibold text-gray-900">
                                        <span className="serif-font bold italic">
                                            Skill
                                        </span>{""}
                                        <span className="bg-linear-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Match</span>

                                    </span>
                                </Link>
                            </div>

                        </div>

                        {/* Navigation Links */}
                        <div className="hidden md:flex items-center gap-6">
                            <Link to={"#"} className="text-gray-700 hover:text-teal-600 transition-colors font-medium">
                                My Analysis
                            </Link>
                            <Link to={"#"} className="text-gray-700 hover:text-teal-600 transition-colors font-medium">
                                Resume Upload
                            </Link>
                            <Link to={"/analyze_my_resume"} className="text-gray-700 hover:text-teal-600 transition-colors font-medium">
                                Analyze Resume
                            </Link>
                        </div>
                        {/* User Dropdown */}
                        <div className="relative">



                            <AnimatePresence>
                                <DropdownMenu>
                                    <DropdownMenuTrigger>
                                        <div
                                            className="flex items-center gap-3 hover:bg-gray-50 rounded-xl p-2 transition-colors"
                                        >
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center text-white font-semibold">
                                                {getInitials(UserData.name)}
                                            </div>
                                            <div className="hidden md:block text-left">
                                                <div className="text-sm font-semibold text-gray-900">{UserData.name}</div>
                                                <div className="text-xs text-gray-500">{UserData.email}</div>
                                            </div>
                                        </div>

                                    </DropdownMenuTrigger>

                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        transition={{ duration: 0.2 }}>

                                        <DropdownMenuContent className="w-[300px] p-0">
                                            <DropdownMenuLabel className="p-0">
                                                <div className="p-4 rounded-md bg-gradient-to-br from-teal-50 to-cyan-50 border-b border-gray-200">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center text-white font-semibold text-lg">
                                                            {getInitials(UserData.name)}
                                                        </div>
                                                        <div>
                                                            <div className="font-semibold text-gray-900">{UserData.name}</div>
                                                            <div className="text-sm text-gray-600">{UserData.email}</div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </DropdownMenuLabel>
                                            <DropdownMenuItem>
                                                <div className="w-full flex items-center gap-3 px-4 py-3 text-left rounded-xl transition-colors">
                                                    <User className="w-5 h-5 text-gray-600" />
                                                    <span className="text-gray-700 font-medium">Edit Profile</span>
                                                </div>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem>
                                                <div className="w-full flex items-center gap-3 px-4 py-3 text-left rounded-xl transition-colors">
                                                    <Lock className="w-5 h-5 text-gray-600" />
                                                    <span className="text-gray-700 font-medium">Change Password</span>
                                                </div>
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />

                                            <DropdownMenuItem className="p-0 hover:bg-white">
                                                <div
                                                    onClick={handleLogout}
                                                    className="w-full m-2 flex items-center gap-3 px-6 py-4 hover:bg-red-200 text-center  rounded-xl transition-colors"
                                                >
                                                    <LogOut className="w-5 h-5 text-red-600" />
                                                    <span className="text-red-600 font-medium">Logout</span>
                                                </div>
                                            </DropdownMenuItem>


                                        </DropdownMenuContent>

                                    </motion.div>
                                </DropdownMenu>
                            </AnimatePresence>


                        </div>
                    </div>
                </div>
            </nav>
            <div className="relative w-full">
                <div className="bg-teal-400 p-24 absolute top-0 left-0 w-full">

                </div>


                {/* Main Content */}
                <main className="max-w-7xl relative mx-auto px-6 py-8 my--72">
                    {children}
                </main>
            </div>

        </div>
    );
};


export default DashboardLayout;