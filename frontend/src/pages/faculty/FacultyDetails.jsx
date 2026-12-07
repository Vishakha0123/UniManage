
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  Users,
  UserRound,
} from "lucide-react";

import { getFaculty } from "../../services/facultyService";

export default function FacultyDetails() {
  const { empid } = useParams();

  const [faculty, setFaculty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      setFaculty(null);

      getFaculty(empid)
        .then((data) => { if (active) setFaculty(data); })
        .catch(() => active && setError("Unable to retrieve faculty profile."))
        .finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; clearTimeout(timer); };
  }, [empid]);

  const detail = (label, value) => (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 break-words font-medium text-slate-900">
        {value ?? "Not provided"}
      </p>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      <Link
        to="/faculty"
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft size={18} />
        Back to Faculty
      </Link>

      {loading && <p>Loading faculty profile...</p>}

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {faculty && !loading && (
        <>
          <div className="rounded-2xl bg-gradient-to-br from-indigo-700 to-violet-700 p-8 text-white">

            <div className="flex flex-wrap items-center gap-5">

              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/20 text-3xl font-bold">
                {faculty.name?.charAt(0).toUpperCase()}
              </div>

              <div className="flex-1">
                <h1 className="text-3xl font-bold">{faculty.name}</h1>

                <p className="mt-2 text-indigo-200">
                  Employee ID: {faculty.empid}
                </p>

                <p className="mt-1 text-sm text-indigo-100">
                  {faculty.education} Â· {faculty.department}
                </p>
              </div>

              <Link
                to={`/faculty/${encodeURIComponent(empid)}/edit`}
                className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-900"
              >
                <Pencil size={17} />
                Edit Profile
              </Link>

            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

            <h2 className="mb-6 flex items-center gap-2 text-lg font-bold">
              <UserRound className="text-indigo-600" />
              Personal Information
            </h2>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {detail("Full Name", faculty.name)}
              {detail("Father's Name", faculty.fname)}
              {detail("Date of Birth", faculty.dob)}
              {detail("Phone Number", faculty.phone || null)}
              {detail("Email Address", faculty.email || null)}
              {detail("Address", faculty.address || null)}
            </div>

          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

            <h2 className="mb-6 flex items-center gap-2 text-lg font-bold">
              <Users className="text-indigo-600" />
              Professional Information
            </h2>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {detail("Employee ID", faculty.empid)}
              {detail("Education", faculty.education)}
              {detail("Department", faculty.department)}

              {detail(
                "Class X Percentage",
                faculty.class_x == null ? null : `${faculty.class_x}%`
              )}

              {detail(
                "Class XII Percentage",
                faculty.class_xii == null ? null : `${faculty.class_xii}%`
              )}
            </div>

          </section>
        </>
      )}
    </div>
  );
}


