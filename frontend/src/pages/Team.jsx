import { useState, useEffect } from "react";
import { io } from "socket.io-client";
import { useSelector } from "react-redux";
import moment from "moment";
import { format } from "date-fns";
import {
  useGetTeamAttendanceQuery,
  useValidateAttendanceMutation,
  useHandleOvertimeMutation,
} from "../store/api/apiSlice";
import { Check, X, Calendar as CalendarIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";

const Team = () => {
  const { user } = useSelector((state) => state.auth);
  const [validateAttendance] = useValidateAttendanceMutation();
  const [handleOvertime] = useHandleOvertimeMutation();
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [remarksDialogOpen, setRemarksDialogOpen] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [pendingValidation, setPendingValidation] = useState(null);
  const limit = 10;

  const { data, isLoading, refetch } = useGetTeamAttendanceQuery({
    search: searchTerm,
    date: dateFilter,
    page: currentPage,
    limit,
  });

  useEffect(() => {
    if (user) {
      const socket = io(import.meta.env.PROD ? '/' : import.meta.env.VITE_SOCKET_URL);
      socket.emit("join", user.id);

      socket.on("notification", (notif) => {
        toast.info(notif.message);
        refetch();
      });

      return () => {
        socket.disconnect();
      };
    }
  }, [user, refetch]);

  const attendance = data?.data;
  const totalPages = data?.pages || 1;

  const onValidate = async (id, status) => {
    if (status === "Invalid") {
      setPendingValidation(id);
      setRemarksDialogOpen(true);
      return;
    }
    try {
      await validateAttendance({
        id,
        validationStatus: status,
      }).unwrap();
      toast.success("Attendance validated");
      refetch();
    } catch (err) {
      toast.error(err.data?.message || "Error validating attendance");
    }
  };

  const handleInvalidate = async () => {
    if (!remarks.trim()) return toast.warning("Please enter remarks");
    try {
      await validateAttendance({
        id: pendingValidation,
        validationStatus: "Invalid",
        validationRemarks: remarks,
      }).unwrap();
      setRemarksDialogOpen(false);
      setRemarks("");
      toast.success("Attendance invalidated");
      refetch();
    } catch (err) {
      toast.error(err.data?.message || "Error invalidating attendance");
    }
  };

  const downloadCSV = () => {
    if (!attendance || attendance.length === 0) return;
    const headers = [
      "Employee",
      "Email",
      "Date",
      "Punch In",
      "Punch Out",
      "Hours",
      "Validation",
      "Overtime",
    ];
    const rows = attendance.map((r) => [
      r.user?.name || "N/A",
      r.user?.email || "N/A",
      r.date,
      r.punchInTime ? moment(r.punchInTime).format("h:mm A") : "-",
      r.punchOutTime ? moment(r.punchOutTime).format("h:mm A") : "-",
      r.workingHours,
      r.validationStatus +
        (r.validationRemarks ? ` (${r.validationRemarks})` : ""),
      r.overtimeRequested
        ? `${r.overtimeStatus} (${r.overtimeHours}h)`
        : "None",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      headers.join(",") +
      "\n" +
      rows.map((e) => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `attendance_report_${moment().format("YYYYMMDD")}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const onOvertime = async (id, status) => {
    try {
      await handleOvertime({ id, overtimeStatus: status }).unwrap();
      refetch();
    } catch {
      alert("Error handling overtime");
    }
  };

  if (isLoading) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search by name..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        <div className="w-full md:w-60">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={`w-full justify-start text-left font-normal ${!dateFilter && "text-muted-foreground"}`}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateFilter ? (
                  format(new Date(dateFilter), "PPP")
                ) : (
                  <span>Filter by date</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={dateFilter ? new Date(dateFilter) : undefined}
                onSelect={(date) => {
                  setDateFilter(date ? format(date, "yyyy-MM-dd") : "");
                  setCurrentPage(1);
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
        <Button onClick={downloadCSV} variant="outline">
          Export CSV
        </Button>
      </div>

      <Card>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>In</TableHead>
                <TableHead>Out</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Selfie</TableHead>
                <TableHead>Validation</TableHead>
                <TableHead>Overtime</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attendance?.map((record) => (
                <TableRow key={record._id}>
                  <TableCell>
                    <div className="font-medium">{record.user?.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {record.user?.email}
                    </div>
                  </TableCell>
                  <TableCell>{record.date}</TableCell>
                  <TableCell>
                    {moment(record.punchInTime).format("h:mm A")}
                  </TableCell>
                  <TableCell>
                    {record.punchOutTime
                      ? moment(record.punchOutTime).format("h:mm A")
                      : "-"}
                  </TableCell>
                  <TableCell>{record.workingHours}</TableCell>
                  <TableCell>
                    {record.selfieImage && (
                      <img
                        src={record.selfieImage}
                        alt="Selfie"
                        className="w-10 h-10 rounded-md object-cover border"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    {record.validationStatus === "Pending" ? (
                      <div className="flex gap-2">
                        <Button
                          size="icon"
                          onClick={() => onValidate(record._id, "Valid")}
                        >
                          <Check />
                        </Button>
                        <Button
                          size="icon"
                          variant="destructive"
                          onClick={() => onValidate(record._id, "Invalid")}
                        >
                          <X />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1 items-start">
                        <Badge
                          variant={
                            record.validationStatus === "Valid"
                              ? "default"
                              : "destructive"
                          }
                          className={
                            record.validationStatus === "Valid"
                              ? "bg-emerald-600"
                              : ""
                          }
                        >
                          {record.validationStatus}
                        </Badge>
                        {record.validationRemarks && (
                          <span
                            className="text-[10px] text-muted-foreground block max-w-37.5 truncate"
                            title={record.validationRemarks}
                          >
                            {record.validationRemarks}
                          </span>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {record.overtimeRequested ? (
                      record.overtimeStatus === "Pending" ? (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            {record.overtimeHours}h
                          </span>
                          <Button
                            size="icon"
                            onClick={() => onOvertime(record._id, "Approved")}
                          >
                            <Check />
                          </Button>
                          <Button
                            size="icon"
                            variant="destructive"
                            onClick={() => onOvertime(record._id, "Rejected")}
                          >
                            <X />
                          </Button>
                        </div>
                      ) : (
                        <Badge
                          variant={
                            record.overtimeStatus === "Approved"
                              ? "default"
                              : "destructive"
                          }
                          className={
                            record.overtimeStatus === "Approved"
                              ? "bg-emerald-600"
                              : ""
                          }
                        >
                          {record.overtimeStatus} ({record.overtimeHours}h)
                        </Badge>
                      )
                    ) : (
                      "-"
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {(!attendance || attendance.length === 0) && (
                <TableRow>
                  <TableCell
                    colSpan="8"
                    className="text-center text-muted-foreground py-6"
                  >
                    No team attendance records found.
                  </TableCell>
                </TableRow>
              )}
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

      <Dialog open={remarksDialogOpen} onOpenChange={setRemarksDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invalidate Attendance</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <Label htmlFor="remarks">Remarks / Reason</Label>
            <Input
              id="remarks"
              placeholder="Reason for invalidation..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRemarksDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleInvalidate}>
              Confirm Invalidate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Team;
