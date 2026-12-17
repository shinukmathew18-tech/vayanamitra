from flask import jsonify, request


def register_link_routes(app, supabase):
    @app.route("/api/links", methods=["GET"])
    def get_links():
        user_id = request.args.get("user_id", "").strip()
        role = request.args.get("role", "student").strip().lower()

        if not user_id:
            return jsonify({"error": "user_id is required"}), 400

        try:
            if role == "student":
                # Fetch parents & teachers connected to this student
                res = (
                    supabase.table("student_links")
                    .select("link_id, student_id, observer_id, relationship, created_at")
                    .eq("student_id", user_id)
                    .execute()
                )
                links = res.data or []
                observer_ids = [row["observer_id"] for row in links]

                users_map = {}
                if observer_ids:
                    u_res = (
                        supabase.table("users")
                        .select("user_id, full_name, email, role")
                        .in_("user_id", observer_ids)
                        .execute()
                    )
                    users_map = {u["user_id"]: u for u in (u_res.data or [])}

                connections = []
                for row in links:
                    obs = users_map.get(row["observer_id"], {})
                    connections.append({
                        "link_id": row["link_id"],
                        "user_id": row["observer_id"],
                        "full_name": obs.get("full_name", "Unknown"),
                        "email": obs.get("email", ""),
                        "relationship": row["relationship"],
                        "created_at": row["created_at"],
                    })

                return jsonify({"connections": connections})

            else:
                # Parent or Teacher: fetch all students connected to them
                res = (
                    supabase.table("student_links")
                    .select("link_id, student_id, observer_id, relationship, created_at")
                    .eq("observer_id", user_id)
                    .execute()
                )
                links = res.data or []
                student_ids = [row["student_id"] for row in links]

                students_map = {}
                if student_ids:
                    u_res = (
                        supabase.table("users")
                        .select("user_id, full_name, email, grade_level, connect_code")
                        .in_("user_id", student_ids)
                        .execute()
                    )
                    students_map = {u["user_id"]: u for u in (u_res.data or [])}

                connections = []
                for row in links:
                    st = students_map.get(row["student_id"], {})
                    connections.append({
                        "link_id": row["link_id"],
                        "user_id": row["student_id"],
                        "full_name": st.get("full_name", "Unknown Student"),
                        "email": st.get("email", ""),
                        "grade_level": st.get("grade_level", ""),
                        "connect_code": st.get("connect_code", ""),
                        "relationship": row["relationship"],
                        "created_at": row["created_at"],
                    })

                return jsonify({"connections": connections})
        except Exception as exc:
            return jsonify({"error": str(exc)}), 500

    @app.route("/api/links", methods=["POST"])
    def create_link():
        data = request.get_json(silent=True) or {}
        observer_id = str(data.get("observer_id", "")).strip()
        identifier = str(data.get("student_identifier", "")).strip()

        if not observer_id or not identifier:
            return jsonify({"error": "observer_id and student email or connect code are required"}), 400

        try:
            # Verify observer is a parent or teacher
            obs_res = (
                supabase.table("users")
                .select("user_id, role")
                .eq("user_id", observer_id)
                .single()
                .execute()
            )
            observer = obs_res.data
            if not observer or observer.get("role") not in ("parent", "teacher"):
                return jsonify({"error": "Only parent or teacher accounts can connect to students."}), 403

            # Find student by email OR connect_code
            if "@" in identifier:
                st_res = (
                    supabase.table("users")
                    .select("user_id, full_name, email, role, grade_level, connect_code")
                    .eq("email", identifier.lower())
                    .eq("role", "student")
                    .execute()
                )
            else:
                st_res = (
                    supabase.table("users")
                    .select("user_id, full_name, email, role, grade_level, connect_code")
                    .eq("connect_code", identifier.upper())
                    .eq("role", "student")
                    .execute()
                )

            if not st_res.data:
                return jsonify({"error": "No student found with that email or connect code."}), 404

            student = st_res.data[0]
            payload = {
                "student_id": student["user_id"],
                "observer_id": observer_id,
                "relationship": observer["role"],
            }

            insert_res = (
                supabase.table("student_links")
                .upsert(payload, on_conflict="student_id,observer_id")
                .execute()
            )
            return jsonify({
                "message": f"Connected to {student['full_name']}!",
                "student": student,
                "link": (insert_res.data or [None])[0],
            }), 201
        except Exception as exc:
            return jsonify({"error": str(exc)}), 500

    @app.route("/api/links", methods=["DELETE"])
    def delete_link():
        data = request.get_json(silent=True) or {}
        link_id = data.get("link_id")

        if not link_id:
            return jsonify({"error": "link_id is required"}), 400

        try:
            supabase.table("student_links").delete().eq("link_id", link_id).execute()
            return jsonify({"message": "Connection removed."})
        except Exception as exc:
            return jsonify({"error": str(exc)}), 500