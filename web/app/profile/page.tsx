import { ProfileView } from "@/components/ProfileView";

export default function Profile(){
    return (
        <ProfileView initialProfile={{
          id: 1,
          user_id: 1,
          headline: 'Full-stack & backend developer',
          bio: null,
          target_role: 'Software Engineer',
          experience_years: 2,
          skills: 'C#, .NET, TypeScript, React, PostgreSQL',
          location: 'Durban, South Africa',
          avatar_url: null,
        
        }}/>
    )
}