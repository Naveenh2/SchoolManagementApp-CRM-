"use client";

import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Users, GraduationCap, BookOpen, ShieldCheck, AlertCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";

type Member = {
  id: number;
  name: string;
  email: string | null;
  mobile: string | null;
  role: string;
  is_active: boolean;
  created_at: Date;
};

type Props = {
  members: Member[];
  studentLimit: number;
};

export default function SchoolMembersDashboard({ members, studentLimit }: Props) {
  const stats = useMemo(() => {
    let principals = 0;
    let teachers = 0;
    let students = 0;
    let admins = 0;

    members.forEach(m => {
      if (m.role === 'principal') principals++;
      else if (m.role === 'teacher') teachers++;
      else if (m.role === 'student') students++;
      else if (m.role === 'admin') admins++;
    });

    return { principals, teachers, students, admins };
  }, [members]);

  const principalsList = members.filter(m => m.role === 'principal');
  const teachersList = members.filter(m => m.role === 'teacher');
  const studentsList = members.filter(m => m.role === 'student');

  const MemberTable = ({ data }: { data: Member[] }) => {
    if (data.length === 0) {
      return (
        <div className="py-8 text-center text-muted-foreground border rounded-lg border-dashed">
          No members found in this category.
        </div>
      );
    }
    
    return (
      <div className="border rounded-lg overflow-hidden relative">
         <div className="overflow-x-auto max-h-[400px]">
        <Table>
          <TableHeader className="bg-muted/50 sticky top-0 z-10">
            <TableRow>
              <TableHead className="w-[80px]">ID</TableHead>
               <TableHead>Created At</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Mobile</TableHead>
              <TableHead className="text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((member) => (
              <TableRow key={member.id} className="hover:bg-muted/30">
                <TableCell className="font-mono text-xs text-muted-foreground">{member.id}</TableCell>
                 <TableCell>{member.created_at.toISOString().split('T')[0] || '-'}</TableCell>
                <TableCell className="font-medium">{member.name}</TableCell>
                <TableCell>{member.email || '-'}</TableCell>
                <TableCell>{member.mobile || '-'}</TableCell>
                <TableCell className="text-right">
                  <Badge variant={member.is_active ? "default" : "secondary"} className={member.is_active ? "bg-emerald-500 hover:bg-emerald-600" : ""}>
                    {member.is_active ? "Active" : "Inactive"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 mt-8">
      {stats.students > studentLimit && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-lg flex items-center gap-3 shadow-sm animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <div>
            <p className="text-sm font-bold">Student limit exceeded subscription limit</p>
            <p className="text-xs mt-0.5">Current students: {stats.students} / Limit: {studentLimit}</p>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-purple-50/50 border-purple-100 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-purple-800">Principals</CardTitle>
            <ShieldCheck className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-900">{stats.principals}</div>
          </CardContent>
        </Card>
        
        <Card className="bg-blue-50/50 border-blue-100 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-blue-800">Teachers</CardTitle>
            <BookOpen className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-900">{stats.teachers}</div>
          </CardContent>
        </Card>
        
        <Card className="bg-emerald-50/50 border-emerald-100 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-emerald-800">Students</CardTitle>
            <GraduationCap className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-900">{stats.students}</div>
          </CardContent>
        </Card>

        <Card className="bg-gray-50/50 border-gray-200 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-gray-800">Total Members</CardTitle>
            <Users className="w-4 h-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{members.length}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border shadow-none overflow-hidden">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl">Member Directory</CardTitle>
          <CardDescription>View all registered members associated with this school.</CardDescription>
        </CardHeader>
        <Separator className="mx-6 w-auto" />
        <CardContent className="pt-6">
          <Tabs defaultValue="principals" className="w-full">
            <TabsList className="mb-6 grid w-full grid-cols-3 max-w-[320px]">
              <TabsTrigger value="principals" className="data-[state=active]:bg-purple-100 data-[state=active]:text-purple-800">Principals</TabsTrigger>
              <TabsTrigger value="teachers" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-800">Teachers</TabsTrigger>
              <TabsTrigger value="students" className="data-[state=active]:bg-emerald-100 data-[state=active]:text-emerald-800">Students</TabsTrigger>
            </TabsList>
            <div className="bg-background rounded-lg shadow-sm border p-4">
               <TabsContent value="principals" className="mt-0 outline-none">
                 <MemberTable data={principalsList} />
               </TabsContent>
               <TabsContent value="teachers" className="mt-0 outline-none">
                 <MemberTable data={teachersList} />
               </TabsContent>
               <TabsContent value="students" className="mt-0 outline-none">
                 <MemberTable data={studentsList} />
               </TabsContent>
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}