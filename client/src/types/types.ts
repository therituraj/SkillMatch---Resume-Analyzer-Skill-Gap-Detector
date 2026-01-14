
export interface userData{
  user_id:string,
  name:string,
  email:string,
  jwt_token:string,
}

export type AuthStore = {
  user: userData | null;
  isAuthenticated: boolean;
  login: (user: userData) => void;
  logout: () => void;
};

export interface signupData{
  full_name:string,
  email:string,
  password:string,
}

export interface loginData{
  email:string,
  password:string,
}

export interface useAuthStoretype{
  user:userData,
  login:(data:loginData)=>Promise<{success:boolean,data?:userData}>,
  logout:()=>void,
}