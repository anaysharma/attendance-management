import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCreateUserMutation,
  useGetAllUsersQuery,
  useAssignTeamMutation,
} from "../store/api/apiSlice";
import { useSelector } from "react-redux";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const Users = () => {
  const { user: currentUser } = useSelector((state) => state.auth);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;

  const { data, isLoading, refetch } = useGetAllUsersQuery({
    search: searchTerm,
    page: currentPage,
    limit,
  });

  const users = data?.data || [];
  const totalPages = data?.pages || 1;

  const [createUser, { isLoading: isCreating }] = useCreateUserMutation();
  const [assignTeam, { isLoading: isAssigning }] = useAssignTeamMutation();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "employee",
  });
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [targetManagerId, setTargetManagerId] = useState("");
  const [teamName, setTeamName] = useState("");

  const managers = users.filter((u) => u.role === "manager");

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await createUser(formData).unwrap();
      refetch();
      toast.success("User created successfully");
    } catch (err) {
      toast.error(err.data?.message || "Error creating user");
    }
  };

  const handleAssignTeam = async () => {
    if (!targetManagerId) return toast.warning("Please select a manager");
    if (selectedUsers.length === 0)
      return toast.warning("Please select at least one employee");

    try {
      await assignTeam({
        userIds: selectedUsers,
        managerId: targetManagerId,
        teamName: teamName.trim() || undefined,
      }).unwrap();

      setSelectedUsers([]);
      setTargetManagerId("");
      setTeamName("");
      refetch();
      toast.success("Team assignment successful");
    } catch (err) {
      toast.error(err.data?.message || "Error assigning team");
    }
  };

  const toggleUser = (userId) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
      <Loader2 className="size-10 animate-spin text-primary" />
      <p className="text-muted-foreground animate-pulse">Fetching users...</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">System Users</h1>
        <div className="flex gap-4">
          {selectedUsers.length > 0 && currentUser.role === "admin" && (
            <div className="flex gap-2 items-center bg-accent/50 p-2 rounded-lg border border-border animate-in fade-in slide-in-from-right-4">
              <Select
                value={targetManagerId}
                onValueChange={setTargetManagerId}
                key={targetManagerId || "empty"}
              >
                <SelectTrigger>
                  {managers.find((m) => m._id === targetManagerId)?.name ||
                    "Manager..."}
                </SelectTrigger>
                <SelectContent>
                  {managers.map((m) => (
                    <SelectItem key={m._id} value={m._id} label={m.name}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                placeholder="Team Name (Optional)"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
              />
              <Button onClick={handleAssignTeam} disabled={isAssigning}>
                {isAssigning && <Loader2 className="mr-2 size-4 animate-spin" />}
                Assign {selectedUsers.length}
              </Button>
            </div>
          )}
          <Input
            placeholder="Search users..."
            className="max-w-xs"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create New User</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreateUser}
            className="flex gap-4 items-end flex-wrap"
          >
            <div className="space-y-2 flex-1 min-w-50">
              <Label>Name</Label>
              <Input
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
            <div className="space-y-2 flex-1 min-w-50">
              <Label>Email</Label>
              <Input
                type="email"
                required
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
              />
            </div>
            <div className="space-y-2 flex-1 min-w-50">
              <Label>Password</Label>
              <Input
                type="password"
                required
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
              />
            </div>
            <div className="space-y-2 flex-1 min-w-50">
              <Label>Role</Label>
              <Select
                value={formData.role}
                onValueChange={(val) => setFormData({ ...formData, role: val })}
                key={formData.role}
              >
                <SelectTrigger className="h-9">
                  {formData.role.charAt(0).toUpperCase() +
                    formData.role.slice(1)}
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee" label="Employee">
                    Employee
                  </SelectItem>
                  <SelectItem value="manager" label="Manager">
                    Manager
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={isCreating}>
              {isCreating && <Loader2 className="mr-2 size-4 animate-spin" />}
              Create User
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Registered Users</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                {currentUser.role === "admin" && (
                  <TableHead className="w-12"></TableHead>
                )}
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Team/Manager</TableHead>
                <TableHead>Created At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow
                  key={user._id}
                  className={user.role !== "employee" ? "opacity-50" : ""}
                >
                  {currentUser.role === "admin" && (
                    <TableCell>
                      <Checkbox
                        checked={selectedUsers.includes(user._id)}
                        onCheckedChange={() => toggleUser(user._id)}
                        disabled={user.role !== "employee"}
                      />
                    </TableCell>
                  )}
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {user.role === "manager" && user.teamName && (
                      <Badge
                        variant="default"
                        className="bg-purple-600 mb-1 block w-fit"
                      >
                        {user.teamName}
                      </Badge>
                    )}
                    {user.managerId ? (
                      <Badge
                        variant="secondary"
                        className="bg-blue-100 text-blue-800 border-blue-200"
                      >
                        {users.find((u) => u._id === user.managerId)?.name ||
                          "Assigned"}
                      </Badge>
                    ) : user.role === "employee" ? (
                      <span className="text-xs text-muted-foreground italic">
                        Unassigned
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    {new Date(user.createdAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              <Button
                variant="outline"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <div className="flex items-center text-sm font-medium">
                Page {currentPage} of {totalPages}
              </div>
              <Button
                variant="outline"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Users;
