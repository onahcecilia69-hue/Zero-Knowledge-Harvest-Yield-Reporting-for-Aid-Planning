import { describe, it, expect, beforeEach } from "vitest";
import { buffCV, uintCV } from "@stacks/transactions";

const ERR_NOT_REGISTERED = 100;
const ERR_INVALID_PROOF = 101;
const ERR_DUPLICATE_SUBMISSION = 102;
const ERR_NOT_AUTHORIZED = 103;
const ERR_INVALID_REGION = 104;
const ERR_INVALID_PROOF_HASH = 105;
const ERR_PROOF_EXPIRED = 106;
const ERR_AGGREGATE_FAILED = 107;
const ERR_REWARD_FAILED = 108;
const ERR_INVALID_REPORT_ID = 109;
const ERR_INVALID_TIMESTAMP = 110;
const ERR_AUTHORITY_NOT_VERIFIED = 111;
const ERR_INVALID_PROOF_LENGTH = 112;
const ERR_INVALID_REWARD_AMOUNT = 113;
const ERR_MAX_REPORTS_EXCEEDED = 114;
const ERR_INVALID_PROOF_CIRCUIT = 115;
const ERR_INVALID_AGGREGATE_TYPE = 116;
const ERR_INVALID_STATUS = 117;
const ERR_INVALID_OWNER = 118;
const ERR_INVALID_UPDATE_PARAM = 119;
const ERR_UPDATE_NOT_ALLOWED = 120;

interface Report {
  proofHash: Uint8Array;
  region: number;
  timestamp: number;
  status: boolean;
}

interface RegionData {
  totalReports: number;
  aggregateValue: number;
}

interface ReportUpdate {
  updateProofHash: Uint8Array;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class YieldReporterMock {
  state: {
    nextReportId: number;
    maxReports: number;
    submissionFee: number;
    authorityContract: string | null;
    proofExpiry: number;
    rewardAmount: number;
    aggregateType: string;
    contractStatus: boolean;
    yieldReports: Map<string, Report>;
    reportsByRegion: Map<number, RegionData>;
    reportUpdates: Map<number, ReportUpdate>;
  } = {
    nextReportId: 0,
    maxReports: 10000,
    submissionFee: 100,
    authorityContract: null,
    proofExpiry: 144,
    rewardAmount: 10,
    aggregateType: "sum",
    contractStatus: true,
    yieldReports: new Map(),
    reportsByRegion: new Map(),
    reportUpdates: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];
  farmerRegistry: Set<string> = new Set(["ST1TEST"]);
  zkVerifier: Map<Uint8Array, boolean> = new Map();
  yieldAggregatorUpdates: Array<{ region: number; proof: Uint8Array }> = [];
  incentiveTokenMints: Array<{ to: string; amount: number }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextReportId: 0,
      maxReports: 10000,
      submissionFee: 100,
      authorityContract: null,
      proofExpiry: 144,
      rewardAmount: 10,
      aggregateType: "sum",
      contractStatus: true,
      yieldReports: new Map(),
      reportsByRegion: new Map(),
      reportUpdates: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.stxTransfers = [];
    this.farmerRegistry = new Set(["ST1TEST"]);
    this.zkVerifier = new Map();
    this.yieldAggregatorUpdates = [];
    this.incentiveTokenMints = [];
  }

  getFarmer(farmer: string): boolean {
    return this.farmerRegistry.has(farmer);
  }

  verifyProof(proof: Uint8Array): Result<boolean> {
    return { ok: true, value: this.zkVerifier.get(proof) ?? true };
  }

  updateAggregate(region: number, proof: Uint8Array): Result<boolean> {
    this.yieldAggregatorUpdates.push({ region, proof });
    return { ok: true, value: true };
  }

  mint(to: string, amount: number): Result<boolean> {
    this.incentiveTokenMints.push({ to, amount });
    return { ok: true, value: true };
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (this.caller !== "ST1TEST") return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.authorityContract !== null) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setMaxReports(newMax: number): Result<boolean> {
    if (this.caller !== "ST1TEST") return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newMax <= 0) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    this.state.maxReports = newMax;
    return { ok: true, value: true };
  }

  setSubmissionFee(newFee: number): Result<boolean> {
    if (this.caller !== "ST1TEST") return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newFee <= 0) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    this.state.submissionFee = newFee;
    return { ok: true, value: true };
  }

  setProofExpiry(newExpiry: number): Result<boolean> {
    if (this.caller !== "ST1TEST") return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newExpiry <= 0) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    this.state.proofExpiry = newExpiry;
    return { ok: true, value: true };
  }

  setRewardAmount(newAmount: number): Result<boolean> {
    if (this.caller !== "ST1TEST") return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newAmount <= 0) return { ok: false, value: ERR_INVALID_REWARD_AMOUNT };
    this.state.rewardAmount = newAmount;
    return { ok: true, value: true };
  }

  setAggregateType(newType: string): Result<boolean> {
    if (this.caller !== "ST1TEST") return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!["sum", "average", "median"].includes(newType)) return { ok: false, value: ERR_INVALID_AGGREGATE_TYPE };
    this.state.aggregateType = newType;
    return { ok: true, value: true };
  }

  setContractStatus(newStatus: boolean): Result<boolean> {
    if (this.caller !== "ST1TEST") return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.contractStatus = newStatus;
    return { ok: true, value: true };
  }

  submitYieldReport(proof: Uint8Array, region: number): Result<number> {
    if (!this.state.contractStatus) return { ok: false, value: ERR_INVALID_STATUS };
    if (this.state.nextReportId >= this.state.maxReports) return { ok: false, value: ERR_MAX_REPORTS_EXCEEDED };
    if (!this.getFarmer(this.caller)) return { ok: false, value: ERR_NOT_REGISTERED };
    const key = `${this.caller}-${this.state.nextReportId}`;
    if (this.state.yieldReports.has(key)) return { ok: false, value: ERR_DUPLICATE_SUBMISSION };
    if (proof.length !== 32) return { ok: false, value: ERR_INVALID_PROOF_HASH };
    if (region <= 0 || region > 1000) return { ok: false, value: ERR_INVALID_REGION };
    if (this.blockHeight < this.blockHeight || this.blockHeight > this.blockHeight + this.state.proofExpiry) return { ok: false, value: ERR_PROOF_EXPIRED };
    if (proof.length !== 32) return { ok: false, value: ERR_INVALID_PROOF_LENGTH };
    if (!this.verifyProof(proof).value) return { ok: false, value: ERR_INVALID_PROOF };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };
    this.stxTransfers.push({ amount: this.state.submissionFee, from: this.caller, to: this.state.authorityContract });
    const id = this.state.nextReportId;
    this.state.yieldReports.set(key, { proofHash: proof, region, timestamp: this.blockHeight, status: true });
    let regionData = this.state.reportsByRegion.get(region) ?? { totalReports: 0, aggregateValue: 0 };
    regionData = { totalReports: regionData.totalReports + 1, aggregateValue: regionData.aggregateValue + 1 };
    this.state.reportsByRegion.set(region, regionData);
    this.updateAggregate(region, proof);
    this.mint(this.caller, this.state.rewardAmount);
    this.state.nextReportId++;
    return { ok: true, value: id };
  }

  updateReport(reportId: number, newProof: Uint8Array): Result<boolean> {
    const key = `${this.caller}-${reportId}`;
    const report = this.state.yieldReports.get(key);
    if (!report) return { ok: false, value: ERR_INVALID_REPORT_ID };
    if (newProof.length !== 32) return { ok: false, value: ERR_INVALID_PROOF_HASH };
    if (newProof.length !== 32) return { ok: false, value: ERR_INVALID_PROOF_LENGTH };
    if (!this.verifyProof(newProof).value) return { ok: false, value: ERR_INVALID_PROOF };
    this.state.yieldReports.set(key, { ...report, proofHash: newProof, timestamp: this.blockHeight });
    this.state.reportUpdates.set(reportId, { updateProofHash: newProof, updateTimestamp: this.blockHeight, updater: this.caller });
    return { ok: true, value: true };
  }

  toggleReportStatus(farmer: string, reportId: number, newStatus: boolean): Result<boolean> {
    if (this.caller !== "ST1TEST") return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (reportId >= this.state.nextReportId) return { ok: false, value: ERR_INVALID_REPORT_ID };
    const key = `${farmer}-${reportId}`;
    const report = this.state.yieldReports.get(key);
    if (!report) return { ok: false, value: ERR_INVALID_REPORT_ID };
    this.state.yieldReports.set(key, { ...report, status: newStatus });
    return { ok: true, value: true };
  }

  getReport(farmer: string, reportId: number): Report | null {
    return this.state.yieldReports.get(`${farmer}-${reportId}`) ?? null;
  }

  getReportsByRegion(region: number): RegionData | null {
    return this.state.reportsByRegion.get(region) ?? null;
  }

  getReportUpdate(reportId: number): ReportUpdate | null {
    return this.state.reportUpdates.get(reportId) ?? null;
  }
}

describe("YieldReporter", () => {
  let contract: YieldReporterMock;

  beforeEach(() => {
    contract = new YieldReporterMock();
    contract.reset();
  });

  it("submits a report successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const proof = new Uint8Array(32).fill(1);
    contract.zkVerifier.set(proof, true);
    const result = contract.submitYieldReport(proof, 1);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const report = contract.getReport("ST1TEST", 0);
    expect(report?.proofHash).toEqual(proof);
    expect(report?.region).toBe(1);
    expect(report?.timestamp).toBe(0);
    expect(report?.status).toBe(true);
    const regionData = contract.getReportsByRegion(1);
    expect(regionData?.totalReports).toBe(1);
    expect(regionData?.aggregateValue).toBe(1);
    expect(contract.stxTransfers).toEqual([{ amount: 100, from: "ST1TEST", to: "ST2TEST" }]);
    expect(contract.yieldAggregatorUpdates).toEqual([{ region: 1, proof }]);
    expect(contract.incentiveTokenMints).toEqual([{ to: "ST1TEST", amount: 10 }]);
  });

  it("rejects unregistered farmer", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.farmerRegistry.clear();
    const proof = new Uint8Array(32).fill(1);
    const result = contract.submitYieldReport(proof, 1);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_REGISTERED);
  });

  it("rejects without authority contract", () => {
    const proof = new Uint8Array(32).fill(1);
    const result = contract.submitYieldReport(proof, 1);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED);
  });

  it("rejects invalid region", () => {
    contract.setAuthorityContract("ST2TEST");
    const proof = new Uint8Array(32).fill(1);
    const result = contract.submitYieldReport(proof, 0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_REGION);
  });

  it("rejects invalid proof hash", () => {
    contract.setAuthorityContract("ST2TEST");
    const proof = new Uint8Array(31).fill(1);
    const result = contract.submitYieldReport(proof, 1);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_PROOF_HASH);
  });

  it("updates a report successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const oldProof = new Uint8Array(32).fill(1);
    const newProof = new Uint8Array(32).fill(2);
    contract.zkVerifier.set(oldProof, true);
    contract.zkVerifier.set(newProof, true);
    contract.submitYieldReport(oldProof, 1);
    const result = contract.updateReport(0, newProof);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const report = contract.getReport("ST1TEST", 0);
    expect(report?.proofHash).toEqual(newProof);
    const update = contract.getReportUpdate(0);
    expect(update?.updateProofHash).toEqual(newProof);
    expect(update?.updater).toBe("ST1TEST");
  });

  it("rejects update for invalid report", () => {
    contract.setAuthorityContract("ST2TEST");
    const newProof = new Uint8Array(32).fill(2);
    const result = contract.updateReport(99, newProof);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_REPORT_ID);
  });

  it("toggles report status successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const proof = new Uint8Array(32).fill(1);
    contract.submitYieldReport(proof, 1);
    const result = contract.toggleReportStatus("ST1TEST", 0, false);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const report = contract.getReport("ST1TEST", 0);
    expect(report?.status).toBe(false);
  });

  it("rejects toggle by non-owner", () => {
    contract.setAuthorityContract("ST2TEST");
    const proof = new Uint8Array(32).fill(1);
    contract.submitYieldReport(proof, 1);
    contract.caller = "ST3FAKE";
    const result = contract.toggleReportStatus("ST1TEST", 0, false);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("sets reward amount successfully", () => {
    const result = contract.setRewardAmount(20);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.rewardAmount).toBe(20);
  });

  it("rejects invalid reward amount", () => {
    const result = contract.setRewardAmount(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_REWARD_AMOUNT);
  });

  it("sets aggregate type successfully", () => {
    const result = contract.setAggregateType("average");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.aggregateType).toBe("average");
  });

  it("rejects invalid aggregate type", () => {
    const result = contract.setAggregateType("invalid");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_AGGREGATE_TYPE);
  });

  it("parses region with Clarity", () => {
    const cv = uintCV(1);
    expect(cv.value).toEqual(BigInt(1));
  });
});